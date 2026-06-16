import { NavLink, Outlet, useNavigate } from "react-router-dom";

import { cn } from "@/lib/cn";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";

function TopNav() {
  const navigate = useNavigate();
  const { accessToken, username, department, logout } = useAuthStore();
  const base = "rounded-md px-3 py-2 text-sm font-semibold transition-colors hover:bg-slate-100";
  const active = "bg-slate-900 text-white hover:bg-slate-900";
  const inactive = "text-slate-700";

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
            NTC
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">Enterprise AI Assistant</div>
            <div className="text-xs text-slate-500">
              {accessToken ? `${username} · ${department}` : "Not signed in"}
            </div>
          </div>
        </div>
        <nav className="flex items-center gap-1">
          {(
            [
              { to: "/", label: "Home", end: true },
              { to: "/chat", label: "Chat", end: false },
              { to: "/knowledge", label: "Knowledge", end: false },
              { to: "/admin", label: "Admin", end: false },
              { to: "/monitoring", label: "Monitoring", end: false },
              { to: "/auth", label: "Auth", end: false }
            ] as const
          ).map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(base, isActive ? active : inactive)}
            >
              {label}
            </NavLink>
          ))}
          {accessToken ? (
            <button
              type="button"
              onClick={() => {
                logout();
                useChatStore.setState({ conversations: [], activeConversationId: null });
                navigate("/auth");
              }}
              className="ml-1 rounded-md px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              Sign out
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}

export function AppShell() {
  return (
    <div className="min-h-screen bg-slate-50">
      <TopNav />
      <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-7xl px-4 py-3">
        <Outlet />
      </main>
    </div>
  );
}
