import { useEffect } from "react";
import { Link } from "react-router-dom";

import { ChatPanel } from "@/components/ChatPanel";
import { Sidebar } from "@/components/Sidebar";
import { useIsAuthenticated } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";

export function ChatPage() {
  const isAuthenticated = useIsAuthenticated();
  const { loadConversations, isLoading, loadError } = useChatStore();

  useEffect(() => {
    if (isAuthenticated) void loadConversations();
  }, [isAuthenticated, loadConversations]);

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-2">
      {!isAuthenticated && (
        <div className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <Link to="/auth" className="font-semibold underline">
            Sign in
          </Link>{" "}
          to use RAG chat with Redis session context.
        </div>
      )}
      {loadError && (
        <div className="shrink-0 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800">
          {loadError}
        </div>
      )}
      {isLoading && <div className="shrink-0 text-sm text-slate-500">Loading…</div>}
      <div className="grid min-h-[500px] flex-1 grid-cols-[280px_1fr] overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Sidebar />
        <ChatPanel />
      </div>
    </div>
  );
}
