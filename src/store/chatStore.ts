import { create } from "zustand";

import { mapConversation } from "@/lib/mapConversation";
import { ApiError } from "@/services/apiClient";
import { streamChatMessage, type ChatSource } from "@/services/chatApi";
import * as conversationsApi from "@/services/conversationsApi";
import { useAuthStore } from "@/store/authStore";

export type MessageRole = "user" | "assistant" | "system";
export type Message = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  sources?: ChatSource[];
};
export type Conversation = {
  id: string;
  title: string;
  department: string;
  messages: Message[];
  updatedAt: number;
};

type ChatState = {
  departments: string[];
  activeDepartment: string | "All";
  searchQuery: string;
  conversations: Conversation[];
  activeConversationId: string | null;
  isStreaming: boolean;
  isLoading: boolean;
  loadError: string | null;
  selectedDocumentId: string | null;
  setDepartment: (dept: string | "All") => void;
  setSearchQuery: (q: string) => void;
  setSelectedDocumentId: (id: string | null) => void;
  loadConversations: () => Promise<void>;
  createConversation: (opts?: { department?: string }) => Promise<void>;
  setActiveConversation: (id: string) => void;
  deleteConversation: (id: string) => Promise<void>;
  sendUserMessage: (content: string) => Promise<void>;
  stopStreaming: () => void;
};

const tempId = (p: string) => `${p}_tmp_${crypto.randomUUID()}`;
const token = () => useAuthStore.getState().accessToken;

export const useChatStore = create<ChatState>((set, get) => ({
  departments: ["All", "HR", "IT", "Network", "Security"],
  activeDepartment: "All",
  searchQuery: "",
  conversations: [],
  activeConversationId: null,
  isStreaming: false,
  isLoading: false,
  loadError: null,
  selectedDocumentId: null,

  setDepartment: (dept) => {
    set({ activeDepartment: dept });
    void get().loadConversations();
  },
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSelectedDocumentId: (id) => set({ selectedDocumentId: id }),

  loadConversations: async () => {
    const t = token();
    if (!t) return set({ conversations: [], activeConversationId: null });
    set({ isLoading: true, loadError: null });
    try {
      const dept = get().activeDepartment;
      const rows = await conversationsApi.listConversations(t, dept === "All" ? undefined : dept);
      const conversations = rows.map(mapConversation);
      set((s) => ({
        conversations,
        activeConversationId: s.activeConversationId ?? conversations[0]?.id ?? null,
        isLoading: false
      }));
    } catch (e) {
      set({
        isLoading: false,
        loadError: e instanceof ApiError ? e.message : "Failed to load conversations"
      });
    }
  },

  createConversation: async (opts) => {
    const t = token();
    if (!t) return;
    const dept = opts?.department && opts.department !== "All" ? opts.department : "IT";
    const created = await conversationsApi.createConversation(t, { department: dept });
    const mapped = mapConversation(created);
    set((s) => ({ conversations: [mapped, ...s.conversations], activeConversationId: mapped.id }));
  },

  setActiveConversation: (id) => set({ activeConversationId: id }),

  deleteConversation: async (id) => {
    const t = token();
    if (t) await conversationsApi.deleteConversation(t, id);
    set((s) => {
      const remaining = s.conversations.filter((c) => c.id !== id);
      return {
        conversations: remaining,
        activeConversationId:
          s.activeConversationId === id ? remaining[0]?.id ?? null : s.activeConversationId
      };
    });
  },

  stopStreaming: () => set({ isStreaming: false }),

  sendUserMessage: async (content) => {
    const text = content.trim();
    const t = token();
    if (!text || !t) return;

    let activeId = get().activeConversationId;
    if (!activeId) {
      await get().createConversation();
      activeId = get().activeConversationId;
    }
    if (!activeId) return;

    const assistantId = tempId("m");
    set((s) => ({
      isStreaming: true,
      conversations: s.conversations.map((c) =>
        c.id !== activeId
          ? c
          : {
              ...c,
              messages: [
                ...c.messages,
                { id: tempId("m"), role: "user", content: text, createdAt: Date.now() },
                { id: assistantId, role: "assistant", content: "", createdAt: Date.now() }
              ]
            }
      )
    }));

    let stopped = false;
    let streamId = activeId;
    const append = (chunk: string) => {
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id !== streamId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + chunk } : m
                )
              }
        )
      }));
    };

    const setSources = (sources: ChatSource[]) => {
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id !== streamId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantId ? { ...m, sources } : m
                )
              }
        )
      }));
    };

    try {
      await streamChatMessage(
        text,
        t,
        activeId,
        append,
        (id) => {
          streamId = id;
          set({ activeConversationId: id });
        },
        setSources,
        () => stopped || !get().isStreaming,
        get().selectedDocumentId || undefined
      );
      const refreshed = await conversationsApi.getConversation(t, streamId);
      const mapped = mapConversation(refreshed);
      set((s) => ({
        conversations: s.conversations.some((c) => c.id === mapped.id)
          ? s.conversations.map((c) => (c.id === mapped.id ? mapped : c))
          : [mapped, ...s.conversations]
      }));
    } catch (e) {
      append(`\n\n[Error] ${e instanceof ApiError ? e.message : "Request failed"}`);
    } finally {
      stopped = true;
      set({ isStreaming: false });
    }
  }
}));
