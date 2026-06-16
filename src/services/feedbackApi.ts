import { apiRequest } from "@/services/apiClient";

export type FeedbackStats = {
  total: number;
  positive: number;
  negative: number;
  satisfaction_pct: number;
};

export function submitFeedback(
  token: string,
  body: { message_id: string; rating: 1 | -1; comment?: string }
) {
  return apiRequest<{ id: string }>("/feedback", {
    method: "POST",
    token,
    body
  });
}

export function getFeedbackStats(token: string) {
  return apiRequest<FeedbackStats>("/feedback/stats", { token });
}
