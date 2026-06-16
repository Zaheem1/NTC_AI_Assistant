import { Link } from "react-router-dom";

import { useIsAuthenticated } from "@/store/authStore";

const STEPS = [
  { n: 1, title: "Start Postgres, Redis, Qdrant, Ollama", detail: "Keep each running in its own window (no Docker needed)." },
  { n: 2, title: "Start API", detail: 'Run: .\\scripts\\start-backend.ps1' },
  { n: 3, title: "Start UI", detail: "Run: npm run dev" },
  { n: 4, title: "Sign in", detail: "Use demo / demo (or admin / admin)" }
];

export function HomePage() {
  const isAuthenticated = useIsAuthenticated();

  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">NTC Enterprise AI Assistant</h1>
        <p className="mt-2 text-slate-600">
          Local setup without Docker. If pages look empty, follow the steps below.
        </p>

        {isAuthenticated ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/chat"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Open Chat
            </Link>
            <Link
              to="/knowledge"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Knowledge Center
            </Link>
            <Link
              to="/monitoring"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              Monitoring
            </Link>
          </div>
        ) : (
          <Link
            to="/auth"
            className="mt-6 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Sign in to get started
          </Link>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-semibold text-slate-900">Local startup (no Docker)</h2>
        <ol className="mt-4 space-y-4">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-3 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                {s.n}
              </span>
              <div>
                <div className="font-medium text-slate-900">{s.title}</div>
                <div className="text-slate-600">{s.detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50 p-6 text-sm text-blue-900">
        <strong>Quick checks</strong>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            API health:{" "}
            <a href="http://127.0.0.1:8000/api/v1/healthz" target="_blank" rel="noreferrer" className="underline">
              http://127.0.0.1:8000/api/v1/healthz
            </a>
          </li>
          <li>
            API docs:{" "}
            <a href="http://127.0.0.1:8000/docs" target="_blank" rel="noreferrer" className="underline">
              http://127.0.0.1:8000/docs
            </a>
          </li>
          <li>UI should be: http://localhost:5173</li>
        </ul>
      </div>
    </div>
  );
}
