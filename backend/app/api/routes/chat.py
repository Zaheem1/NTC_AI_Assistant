import json
import time
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.auth import CurrentUser, get_current_user
from app.dependencies.db import get_db
from app.middleware.metrics import CHAT_REQUESTS, RAG_LATENCY
from app.schemas.chat import ChatRequest
from app.services.audit_service import AuditService
from app.services.context_service import ContextService
from app.services.conversation_service import ConversationService
from app.services.llm_service import generate_answer_stream
from app.services.rag_service import RagService
from app.services.user_service import UserService

router = APIRouter()


@router.post("/stream")
async def chat_stream(
    payload: ChatRequest,
    user: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message is required")

    UserService(db).get_or_create(username=user.username, department=user.department)
    conv_svc = ConversationService(db)
    audit = AuditService(db)
    ctx = ContextService()
    rag = RagService()

    if payload.conversation_id:
        convo = conv_svc.get_for_user(user, payload.conversation_id)
        if not convo:
            raise HTTPException(status_code=404, detail="Conversation not found")
    else:
        convo = conv_svc.create(
            user,
            title="New conversation",
            department=user.department,
            with_welcome_message=False,
        )

    conv_id = str(convo.id)
    history = ctx.get_history(conv_id)
    if not history and convo.messages:
        history = ctx.seed_from_db_messages(conv_id, convo.messages)

    conv_svc.update_title_if_default(convo, payload.message)
    conv_svc.add_message(convo, role="user", content=payload.message.strip())
    ctx.append_turn(conv_id, "user", payload.message.strip())

    rag_start = time.perf_counter()
    chunks = rag.retrieve(
        payload.message,
        department=user.department,
        document_id=payload.document_id,
        top_k=4,
    )
    RAG_LATENCY.observe(time.perf_counter() - rag_start)

    ctx.set_rag_context(
        conv_id,
        query=payload.message,
        chunks=[
            {"filename": c.filename, "text": c.text, "score": c.score, "document_id": c.document_id}
            for c in chunks
        ],
    )

    audit.log(
        actor_username=user.username,
        action="chat.message.user",
        resource_type="conversation",
        resource_id=conv_id,
        detail=f"rag_hits={len(chunks)} redis_ctx={len(history)}",
    )

    sources = [
        {"filename": c.filename, "document_id": c.document_id, "score": round(c.score, 3)}
        for c in chunks
    ]

    async def event_stream() -> AsyncGenerator[bytes, None]:
        if payload.conversation_id is None:
            yield f"event: conversation\ndata: {convo.id}\n\n".encode()

        if sources:
            yield f"event: sources\ndata: {json.dumps(sources)}\n\n".encode()

        assistant_parts: list[str] = []
        full_history = history + [{"role": "user", "content": payload.message.strip()}]
        async for token in generate_answer_stream(
            question=payload.message,
            username=user.username,
            department=user.department,
            chunks=chunks,
            history=full_history,
        ):
            assistant_parts.append(token)
            yield f"data: {token}\n\n".encode()

        text = "".join(assistant_parts).strip()
        conv_svc.add_message(convo, role="assistant", content=text)
        ctx.append_turn(conv_id, "assistant", text)
        audit.log(
            actor_username=user.username,
            action="chat.message.assistant",
            resource_type="conversation",
            resource_id=conv_id,
            detail=f"chars={len(text)}",
        )
        CHAT_REQUESTS.labels(status="ok").inc()
        yield b"data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
