import { apiRequest } from "@/services/apiClient";

export type ApiUser = { id: number; username: string; department_name: string; role: string };
export type ApiAuditLog = {
  id: string;
  actor_username: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  detail: string | null;
  created_at: string;
};
export type ApiStats = {
  users: number;
  conversations: number;
  messages: number;
  documents: number;
  indexed_documents: number;
  audit_events: number;
};

export function getStats(token: string) {
  return apiRequest<ApiStats>("/admin/stats", { token });
}

export function getUsers(token: string) {
  return apiRequest<ApiUser[]>("/admin/users", { token });
}

export function getAuditLogs(token: string) {
  return apiRequest<ApiAuditLog[]>("/admin/audit-logs", { token });
}
