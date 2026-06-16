import type { ApiConversation } from "@/services/conversationsApi";
import type { Conversation, Message, MessageRole } from "@/store/chatStore";

export function mapConversation(api: ApiConversation): Conversation {
  return {
    id: api.id,
    title: api.title,
    department: api.department,
    updatedAt: new Date(api.updated_at).getTime(),
    messages: api.messages.map(
      (m): Message => ({
        id: m.id,
        role: m.role as MessageRole,
        content: m.content,
        createdAt: new Date(m.created_at).getTime()
      })
    )
  };
}
