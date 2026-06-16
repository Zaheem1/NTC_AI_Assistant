import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { ApiError } from "@/services/apiClient";
import * as documentsApi from "@/services/documentsApi";
import type { ApiDocument } from "@/services/documentsApi";
import { useAuthStore, useIsAuthenticated } from "@/store/authStore";

const DEPARTMENTS = ["All", "HR", "IT", "Network", "Security"] as const;

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "indexed"
      ? "bg-green-100 text-green-800"
      : status === "failed"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-800";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`}>{status}</span>;
}

export function KnowledgePage() {
  const isAuthenticated = useIsAuthenticated();
  const token = useAuthStore((s) => s.accessToken);

  const [docs, setDocs] = useState<ApiDocument[]>([]);
  const [department, setDepartment] = useState("IT");
  const [filterDept, setFilterDept] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [tags, setTags] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setListLoading(true);
    setError(null);
    try {
      const rows = await documentsApi.listDocuments(
        token,
        filterDept === "All" ? undefined : filterDept
      );
      setDocs(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load documents");
    } finally {
      setListLoading(false);
    }
  }, [token, filterDept]);

  useEffect(() => {
    void load();
  }, [load]);

  // Poll while any document is still indexing
  const hasPending = docs.some((d) => d.status === "pending");
  useEffect(() => {
    if (!hasPending || !token) return;
    const id = setInterval(() => void load(), 3000);
    return () => clearInterval(id);
  }, [hasPending, token, load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.original_filename.toLowerCase().includes(q) ||
        d.tags.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q)
    );
  }, [docs, search]);

  const onUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !file) return;
    setLoading(true);
    setError(null);
    try {
      await documentsApi.uploadDocument(token, file, department, tags);
      setFile(null);
      setTags("");
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  if (!isAuthenticated) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm">
        <Link to="/auth" className="font-semibold underline">
          Sign in
        </Link>{" "}
        to upload and index documents in the knowledge base.
      </div>
    );
  }

  return (
    <div className="ntc-scroll space-y-6 overflow-y-auto pb-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Knowledge Center</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload organizational documents. They are parsed, chunked, embedded, and stored in Qdrant
          for RAG-powered chat answers.
        </p>
      </div>

      <form
        onSubmit={(e) => void onUpload(e)}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-sm font-semibold text-slate-900">Upload document</h2>
        <p className="text-xs text-slate-500">
          Supported: PDF, DOCX, CSV, XLSX, HTML, TXT (max 25 MB)
        </p>

        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center"
        >
          {file ? (
            <p className="text-sm font-medium text-slate-800">{file.name}</p>
          ) : (
            <p className="text-sm text-slate-500">Drag & drop a file here, or browse below</p>
          )}
          <input
            type="file"
            accept=".pdf,.docx,.doc,.csv,.xlsx,.xls,.html,.htm,.txt"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-3 text-sm"
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-sm">
            <span className="text-xs font-medium text-slate-600">Department</span>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            >
              {DEPARTMENTS.filter((d) => d !== "All").map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="text-xs font-medium text-slate-600">Tags</span>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="policy, onboarding, network"
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </label>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={!file || loading}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Uploading…" : "Upload & index"}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-slate-900">Documents ({filtered.length})</h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or tags…"
              className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>
        </div>

        {listLoading && docs.length === 0 && (
          <p className="mt-4 text-sm text-slate-500">Loading documents…</p>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-2">Name</th>
                <th className="py-2 pr-2">Department</th>
                <th className="py-2 pr-2">Tags</th>
                <th className="py-2 pr-2">Status</th>
                <th className="py-2 pr-2">Chunks</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => (
                <tr key={d.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 pr-2">
                    <div className="font-medium text-slate-900">{d.original_filename}</div>
                    {d.error_message && (
                      <div className="mt-1 text-xs text-red-600">{d.error_message}</div>
                    )}
                  </td>
                  <td className="py-3 pr-2">{d.department}</td>
                  <td className="py-3 pr-2 text-slate-600">{d.tags || "—"}</td>
                  <td className="py-3 pr-2">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="py-3 pr-2">{d.chunk_count}</td>
                  <td className="space-x-2 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => token && void documentsApi.reindexDocument(token, d.id).then(load)}
                      className="text-xs font-semibold text-slate-700 hover:underline"
                    >
                      Re-index
                    </button>
                    <button
                      type="button"
                      onClick={() => token && void documentsApi.deleteDocument(token, d.id).then(load)}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !listLoading && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No documents yet. Upload your first file above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
