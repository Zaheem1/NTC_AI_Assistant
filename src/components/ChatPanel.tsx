import { useEffect, useMemo, useRef, useState } from "react";

import { FeedbackButtons } from "@/components/FeedbackButtons";
import { cn } from "@/lib/cn";
import * as documentsApi from "@/services/documentsApi";
import type { ApiDocument } from "@/services/documentsApi";
import { useAuthStore, useIsAuthenticated } from "@/store/authStore";
import { useChatStore, type Message } from "@/store/chatStore";

function Bubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  const isAssistant = msg.role === "assistant";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap break-words",
          isUser ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-900"
        )}
      >
        {msg.content}
        {isAssistant && msg.sources && msg.sources.length > 0 && (
          <div className="mt-3 border-t border-slate-300 pt-2">
            <div className="text-[11px] font-semibold uppercase text-slate-500">Sources</div>
            <ul className="mt-1 space-y-1">
              {msg.sources.map((s) => (
                <li key={s.document_id} className="text-xs text-slate-600">
                  📄 {s.filename}
                  <span className="ml-1 text-slate-400">({Math.round(s.score * 100)}% match)</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {isAssistant && msg.content && !msg.content.startsWith("[Error]") && (
          <FeedbackButtons messageId={msg.id} />
        )}
      </div>
    </div>
  );
}

export function ChatPanel() {
  const isAuthenticated = useIsAuthenticated();
  const token = useAuthStore((s) => s.accessToken);
  const {
    conversations,
    activeConversationId,
    isStreaming,
    sendUserMessage,
    stopStreaming,
    selectedDocumentId,
    setSelectedDocumentId
  } = useChatStore();
  const convo = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );
  const [draft, setDraft] = useState("");
  const [docs, setDocs] = useState<ApiDocument[]>([]);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [convo?.messages.length, isStreaming, convo?.messages.at(-1)?.content]);

  useEffect(() => {
    if (token) {
      void documentsApi.listDocuments(token).then(setDocs).catch(console.error);
    }
  }, [token]);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden bg-slate-50">
      <header className="shrink-0 border-b border-slate-200 bg-white px-4 py-3">
        <div className="text-sm font-semibold">{convo?.title ?? "Select a conversation"}</div>
        <div className="text-xs text-slate-500">
          RAG + Redis context · rate-limited API · feedback on answers
        </div>
      </header>

      <div
        ref={listRef}
        className="ntc-scroll min-h-0 flex-1 space-y-4 px-4 py-4"
        aria-label="Chat messages"
      >
        {convo?.messages.length ? (
          convo.messages.map((m) => <Bubble key={m.id} msg={m} />)
        ) : (
          <p className="text-sm text-slate-500">No messages yet. Start a conversation.</p>
        )}
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-white p-3">
        <div className="mx-auto flex max-w-4xl flex-col gap-2">
          {isAuthenticated && (
            <div className="flex">
              <select
                value={selectedDocumentId ?? "All"}
                onChange={(e) => setSelectedDocumentId(e.target.value === "All" ? null : e.target.value)}
                className="max-w-xs rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700"
              >
                <option value="All">All Documents</option>
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.original_filename}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (draft.trim()) {
                    void sendUserMessage(draft);
                    setDraft("");
                  }
                }
              }}
              disabled={!isAuthenticated || isStreaming}
              placeholder={isAuthenticated ? "Ask about internal documents…" : "Sign in to chat"}
              rows={2}
              className="min-h-10 max-h-32 flex-1 resize-y rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="h-10 shrink-0 rounded-md border px-4 text-sm font-semibold"
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                disabled={!isAuthenticated}
                onClick={() => {
                  if (draft.trim()) {
                    void sendUserMessage(draft);
                    setDraft("");
                  }
                }}
                className="h-10 shrink-0 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                Send
              </button>
            )}
          </div>
        </div>
      </footer>
    </section>
  );
}
