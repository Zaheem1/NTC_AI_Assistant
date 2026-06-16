import logging
from collections.abc import AsyncGenerator

import httpx

from app.core.settings import Settings
from app.services.rag_service import RetrievedChunk

logger = logging.getLogger(__name__)


async def generate_answer_stream(
    *,
    question: str,
    username: str,
    department: str,
    chunks: list[RetrievedChunk],
    history: list[dict[str, str]] | None = None,
) -> AsyncGenerator[str, None]:
    settings = Settings()
    rag_context = "\n\n".join(f"--- Document: {c.filename} ---\n{c.text}" for c in chunks)
    history = history or []

    if settings.ollama_base_url:
        messages = _build_messages(question, rag_context, department, history)
        async for token in _ollama_stream(settings.ollama_base_url, settings.ollama_model, messages):
            yield token
        return

    intro = f"Answer for {username} ({department}):\n\n"
    yield intro
    if history and len(history) > 1:
        yield f"(Using {len(history)} prior messages from session context)\n\n"
    if chunks:
        yield "Based on internal documents:\n\n"
        for c in chunks:
            yield f"• {c.filename}: {c.text[:280].strip()}...\n"
        yield "\n\nSummary: "
        yield f'Your question was "{question.strip()}". '
        yield f"I found {len(chunks)} relevant section(s) in the knowledge base."
    else:
        yield "No matching documents were found in the knowledge base. "
        yield "Upload documents in Knowledge Center or refine your question."


def _build_messages(
    question: str,
    context: str,
    department: str,
    history: list[dict[str, str]],
) -> list[dict[str, str]]:
    system_prompt = f"You are the NTC Enterprise AI Assistant for department {department}.\nUse ONLY the context below. If context is insufficient, say so clearly.\n\nRetrieved knowledge:\n{context or 'No context available.'}"
    
    messages = [{"role": "system", "content": system_prompt}]
    
    if history:
        for m in history[:-1]:  # exclude current question if duplicated
            messages.append({"role": m["role"], "content": m["content"]})
            
    messages.append({"role": "user", "content": question})
    return messages


async def _ollama_stream(base_url: str, model: str, messages: list[dict[str, str]]) -> AsyncGenerator[str, None]:
    url = f"{base_url.rstrip('/')}/api/chat"
    payload = {"model": model, "messages": messages, "stream": True}
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream("POST", url, json=payload) as response:
                response.raise_for_status()
                async for line in response.aiter_lines():
                    if not line:
                        continue
                    import json

                    data = json.loads(line)
                    msg = data.get("message", {})
                    token = msg.get("content", "")
                    if token:
                        yield token
                    if data.get("done"):
                        break
    except Exception as e:
        logger.warning("Ollama unavailable: %s", e)
        yield f"\n[LLM unavailable: {e}]"
