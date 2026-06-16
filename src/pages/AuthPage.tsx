import { FormEvent, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "@/store/authStore";

export function AuthPage() {
  const navigate = useNavigate();
  const { accessToken, username, department, roles, login, logout, isLoading, error, clearError } =
    useAuthStore();
  const [user, setUser] = useState("demo");
  const [pass, setPass] = useState("demo");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    try {
      await login(user, pass);
      navigate("/chat");
    } catch {
      /* stored */
    }
  };

  if (accessToken) {
    return (
      <div className="mx-auto max-w-md rounded-xl border bg-white p-6">
        <h2 className="text-lg font-semibold">Signed in</h2>
        <p className="mt-2 text-sm text-slate-600">
          {username} · {department} · roles: {roles.join(", ")}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Use username <strong>admin</strong> for Admin portal access.
        </p>
        <button type="button" onClick={logout} className="mt-4 rounded-md border px-4 py-2 text-sm">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)} className="mx-auto max-w-md space-y-4 rounded-xl border bg-white p-6">
      <h2 className="text-lg font-semibold">Sign in</h2>
      <input
        value={user}
        onChange={(e) => setUser(e.target.value)}
        className="w-full rounded-md border px-3 py-2 text-sm"
        placeholder="Username"
      />
      <input
        type="password"
        value={pass}
        onChange={(e) => setPass(e.target.value)}
        className="w-full rounded-md border px-3 py-2 text-sm"
        placeholder="Password"
      />
      {error && <div className="text-sm text-red-600">{error}</div>}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full rounded-md bg-slate-900 py-2 text-sm font-semibold text-white"
      >
        {isLoading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
