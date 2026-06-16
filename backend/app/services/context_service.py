import json
import logging
from typing import Any

from app.services.redis_client import get_redis, redis_ping

logger = logging.getLogger(__name__)

CTX_PREFIX = "ntc:ctx:"
RAG_PREFIX = "ntc:rag:"
TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days
MAX_HISTORY = 12


class ContextService:
    """Stores short-term chat + RAG context in Redis for multi-turn conversations."""

    def _ctx_key(self, conversation_id: str) -> str:
        return f"{CTX_PREFIX}{conversation_id}"

    def _rag_key(self, conversation_id: str) -> str:
        return f"{RAG_PREFIX}{conversation_id}"

    def _available(self) -> bool:
        return redis_ping()

    def get_history(self, conversation_id: str) -> list[dict[str, str]]:
        if not self._available():
            return []
        try:
            raw = get_redis().get(self._ctx_key(conversation_id))
            if not raw:
                return []
            data = json.loads(raw)
            if isinstance(data, list):
                return [{"role": m["role"], "content": m["content"]} for m in data[-MAX_HISTORY:]]
        except Exception as e:
            logger.warning("Redis get_history failed: %s", e)
        return []

    def seed_from_db_messages(self, conversation_id: str, messages: list[Any]) -> list[dict[str, str]]:
        history = [
            {"role": m.role, "content": m.content}
            for m in messages
            if m.role in {"user", "assistant"} and m.content.strip()
        ][-MAX_HISTORY:]
        if history and self._available():
            self._save_history(conversation_id, history)
        return history

    def append_turn(self, conversation_id: str, role: str, content: str) -> None:
        if not self._available() or not content.strip():
            return
        history = self.get_history(conversation_id)
        history.append({"role": role, "content": content.strip()})
        self._save_history(conversation_id, history[-MAX_HISTORY:])

    def _save_history(self, conversation_id: str, history: list[dict[str, str]]) -> None:
        try:
            get_redis().setex(
                self._ctx_key(conversation_id),
                TTL_SECONDS,
                json.dumps(history),
            )
        except Exception as e:
            logger.warning("Redis save_history failed: %s", e)

    def set_rag_context(
        self,
        conversation_id: str,
        *,
        query: str,
        chunks: list[dict[str, Any]],
    ) -> None:
        if not self._available():
            return
        payload = {
            "query": query,
            "chunks": chunks,
        }
        try:
            get_redis().setex(
                self._rag_key(conversation_id),
                TTL_SECONDS,
                json.dumps(payload),
            )
        except Exception as e:
            logger.warning("Redis set_rag_context failed: %s", e)

    def get_rag_context_text(self, conversation_id: str) -> str:
        if not self._available():
            return ""
        try:
            raw = get_redis().get(self._rag_key(conversation_id))
            if not raw:
                return ""
            data = json.loads(raw)
            chunks = data.get("chunks") or []
            parts = [f"- {c.get('filename', '?')}: {c.get('text', '')[:400]}" for c in chunks]
            return "\n".join(parts)
        except Exception as e:
            logger.warning("Redis get_rag_context failed: %s", e)
            return ""

    def clear(self, conversation_id: str) -> None:
        if not self._available():
            return
        try:
            r = get_redis()
            r.delete(self._ctx_key(conversation_id), self._rag_key(conversation_id))
        except Exception as e:
            logger.warning("Redis clear failed: %s", e)
