import { apiRequest } from "@/services/apiClient";

export type ApiDocument = {
  id: string;
  original_filename: string;
  content_type: string;
  department: string;
  tags: string;
  version: number;
  status: string;
  chunk_count: number;
  error_message: string | null;
  owner_username: string;
  created_at: string;
  updated_at: string;
};

export function listDocuments(token: string, department?: string) {
  const q = department && department !== "All" ? `?department=${encodeURIComponent(department)}` : "";
  return apiRequest<ApiDocument[]>(`/documents${q}`, { token });
}

export function uploadDocument(
  token: string,
  file: File,
  department: string,
  tags: string
) {
  const form = new FormData();
  form.append("file", file);
  form.append("department", department);
  form.append("tags", tags);
  return apiRequest<ApiDocument>("/documents/upload", { token, formData: form });
}

export function updateDocumentTags(token: string, id: string, tags: string) {
  return apiRequest<ApiDocument>(`/documents/${id}/tags`, {
    method: "PATCH",
    token,
    body: { tags }
  });
}

export function reindexDocument(token: string, id: string) {
  return apiRequest<ApiDocument>(`/documents/${id}/reindex`, { method: "POST", token });
}

export function deleteDocument(token: string, id: string) {
  return apiRequest<void>(`/documents/${id}`, { method: "DELETE", token });
}
