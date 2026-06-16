import { useEffect, useState } from "react";

import { getSystemStatus, type SystemStatus } from "@/services/monitoringApi";

type StatusWithObs = SystemStatus & {
  observability?: { prometheus?: string; grafana?: string; loki?: string };
};

export function MonitoringPage() {
  const [status, setStatus] = useState<StatusWithObs | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    void getSystemStatus()
      .then((s) => setStatus(s as StatusWithObs))
      .catch(() => setError("Cannot reach monitoring API. Is the backend running on :8000?"));
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, []);

  const obs = status?.observability;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">System status</h2>
          <button
            type="button"
            onClick={load}
            className="text-sm font-semibold text-slate-700 hover:underline"
          >
            Refresh
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        {status && (
          <div className="mt-4 space-y-3">
            <div className="text-sm">
              Overall:{" "}
              <span
                className={
                  status.status === "healthy"
                    ? "font-semibold text-green-700"
                    : "font-semibold text-amber-700"
                }
              >
                {status.status}
              </span>{" "}
              · Uptime {status.uptime_seconds}s
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {Object.entries(status.checks).map(([name, value]) => (
                <div key={name} className="rounded-lg border p-3 text-sm">
                  <div className="font-medium capitalize">{name}</div>
                  <div className={value === "ok" ? "text-green-700" : "text-red-700"}>{value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-white p-6">
        <h3 className="font-semibold">Observability stack</h3>
        <p className="mt-1 text-sm text-slate-600">
          Start Grafana, Prometheus, and Loki (Docker required only for this stack):
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
          docker compose -f docker-compose.observability.yml up -d
        </pre>
        <ul className="mt-4 space-y-2 text-sm">
          <li>
            <a href="http://localhost:3000" target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">
              Grafana
            </a>{" "}
            — admin / admin · dashboard: NTC AI Assistant Overview
          </li>
          <li>
            <a href="http://localhost:9090" target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">
              Prometheus
            </a>{" "}
            — scrapes <code className="rounded bg-slate-100 px-1">/api/v1/monitoring/metrics</code>
          </li>
          <li>
            <a href="http://localhost:3100" target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">
              Loki
            </a>{" "}
            — ingests JSON logs from <code className="rounded bg-slate-100 px-1">backend/logs/ntc.log</code>
          </li>
        </ul>
        {obs && (
          <p className="mt-3 text-xs text-slate-500">
            API reports: Prometheus {obs.prometheus}, Grafana {obs.grafana}, Loki {obs.loki}
          </p>
        )}
      </div>
    </div>
  );
}
