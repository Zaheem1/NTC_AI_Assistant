import { useMemo } from "react";

import { cn } from "@/lib/cn";
import { useChatStore } from "@/store/chatStore";

export function Sidebar() {
  const {
    departments,
    activeDepartment,
    searchQuery,
    conversations,
    activeConversationId,
    setDepartment,
    setSearchQuery,
    setActiveConversation,
    createConversation,
    deleteConversation
  } = useChatStore();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations
      .filter((c) => (activeDepartment === "All" ? true : c.department === activeDepartment))
      .filter((c) => (q ? c.title.toLowerCase().includes(q) : true))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [activeDepartment, conversations, searchQuery]);

  return (
    <aside className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 p-3">
        <div className="text-sm font-semibold">Conversations</div>
        <button
          type="button"
          onClick={() => void createConversation({ department: activeDepartment })}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
        >
          New
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3">
        <select
          value={activeDepartment}
          onChange={(e) => setDepartment(e.target.value)}
          className="h-9 rounded-md border border-slate-300 px-2 text-sm"
        >
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search"
          className="h-9 rounded-md border border-slate-300 px-2 text-sm"
        />
      </div>
      <div className="ntc-scroll min-h-0 flex-1 px-2 pb-3">
        {filtered.map((c) => (
          <div
            key={c.id}
            className={cn(
              "group mb-1 flex items-start justify-between rounded-md px-2 py-2 hover:bg-slate-50",
              c.id === activeConversationId && "bg-slate-100"
            )}
          >
            <button type="button" onClick={() => setActiveConversation(c.id)} className="min-w-0 flex-1 text-left">
              <div className="truncate text-sm font-medium">{c.title}</div>
              <div className="text-[11px] text-slate-500">{c.department}</div>
            </button>
            <button
              type="button"
              onClick={() => void deleteConversation(c.id)}
              className="invisible rounded px-2 text-xs text-slate-500 group-hover:visible hover:bg-slate-200"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </aside>
  );
}
