import { API_BASE_URL } from "@/lib/config";
import { ApiError } from "@/services/apiClient";

export type ChatSource = {
  filename: string;
  document_id: string;
  score: number;
};

export async function streamChatMessage(
  message: string,
  token: string,
  conversationId?: string,
  onToken?: (t: string) => void,
  onConversationCreated?: (id: string) => void,
  onSources?: (sources: ChatSource[]) => void,
  shouldStop?: () => boolean,
  documentId?: string
) {
  const body: Record<string, unknown> = { message };
  if (conversationId) body.conversation_id = conversationId;
  if (documentId && documentId !== "All") body.document_id = documentId;

  const res = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      Accept: "text/event-stream"
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const json = (await res.json()) as { detail?: string };
      if (json.detail) detail = json.detail;
    } catch {
      /* ignore */
    }
    throw new ApiError(detail, res.status);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("Streaming not supported");

  const decoder = new TextDecoder();
  let buffer = "";
  while (!shouldStop()) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() ?? "";
    for (const block of events) {
      let eventName = "message";
      const dataParts: string[] = [];
      for (const line of block.split("\n")) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) dataParts.push(line.slice(5).trimStart());
      }
      const data = dataParts.join("\n");
      if (!data) continue;
      if (eventName === "conversation") {
        onConversationCreated?.(data);
        continue;
      }
      if (eventName === "sources") {
        try {
          onSources?.(JSON.parse(data) as ChatSource[]);
        } catch {
          /* ignore */
        }
        continue;
      }
      if (data === "[DONE]") return;
      onToken?.(data);
    }
  }
}
