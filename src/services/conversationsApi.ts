import { apiRequest } from "@/services/apiClient";

export type ApiMessage = { id: string; role: string; content: string; created_at: string };
export type ApiConversation = {
  id: string;
  title: string;
  department: string;
  updated_at: string;
  messages: ApiMessage[];
};

export function listConversations(token: string, department?: string) {
  const q = department && department !== "All" ? `?department=${encodeURIComponent(department)}` : "";
  return apiRequest<ApiConversation[]>(`/conversations${q}`, { token });
}

export function createConversation(token: string, body: { department: string; title?: string }) {
  return apiRequest<ApiConversation>("/conversations", {
    method: "POST",
    token,
    body: { title: body.title ?? "New conversation", department: body.department }
  });
}

export function getConversation(token: string, id: string) {
  return apiRequest<ApiConversation>(`/conversations/${id}`, { token });
}

export function deleteConversation(token: string, id: string) {
  return apiRequest<void>(`/conversations/${id}`, { method: "DELETE", token });
}
