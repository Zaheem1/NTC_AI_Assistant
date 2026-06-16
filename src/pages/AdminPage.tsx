import { useEffect, useState } from "react";

import * as adminApi from "@/services/adminApi";
import type { ApiAuditLog, ApiStats, ApiUser } from "@/services/adminApi";
import { getFeedbackStats, type FeedbackStats } from "@/services/feedbackApi";
import { useAuthStore } from "@/store/authStore";

export function AdminPage() {
  const token = useAuthStore((s) => s.accessToken);
  const [stats, setStats] = useState<ApiStats | null>(null);
  const [feedback, setFeedback] = useState<FeedbackStats | null>(null);
  const [users, setUsers] = useState<ApiUser[]>([]);
  const [logs, setLogs] = useState<ApiAuditLog[]>([]);

  useEffect(() => {
    if (!token) return;
    void Promise.all([
      adminApi.getStats(token).then(setStats),
      getFeedbackStats(token).then(setFeedback),
      adminApi.getUsers(token).then(setUsers),
      adminApi.getAuditLogs(token).then(setLogs)
    ]);
  }, [token]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">Admin Portal</h1>
        <p className="text-sm text-slate-600">Users, analytics, audit trail, and satisfaction metrics</p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-6">
          <h3 className="font-semibold text-green-900">User satisfaction</h3>
          <div className="mt-2 grid gap-4 sm:grid-cols-4">
            <div>
              <div className="text-2xl font-bold text-green-800">{feedback.satisfaction_pct}%</div>
              <div className="text-xs text-green-700">Satisfaction</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{feedback.positive}</div>
              <div className="text-xs text-slate-600">👍 Positive</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{feedback.negative}</div>
              <div className="text-xs text-slate-600">👎 Negative</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{feedback.total}</div>
              <div className="text-xs text-slate-600">Total ratings</div>
            </div>
          </div>
        </div>
      )}

      {stats && (
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Object.entries(stats).map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-white p-4">
              <div className="text-xs uppercase text-slate-500">{k.replace(/_/g, " ")}</div>
              <div className="text-2xl font-bold">{v}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-6">
          <h3 className="font-semibold">Users</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {users.map((u) => (
              <li key={u.id} className="flex justify-between border-b pb-2">
                <span>{u.username}</span>
                <span className="text-slate-500">
                  {u.department_name} · {u.role}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border bg-white p-6">
          <h3 className="font-semibold">Recent audit logs</h3>
          <ul className="ntc-scroll mt-3 max-h-80 space-y-2 text-xs">
            {logs.map((l) => (
              <li key={l.id} className="border-b pb-2">
                <div className="font-medium">{l.action}</div>
                <div className="text-slate-500">
                  {l.actor_username} · {l.resource_type} · {new Date(l.created_at).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
