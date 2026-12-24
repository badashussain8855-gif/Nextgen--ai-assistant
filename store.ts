import { create } from "zustand";

export type Role = "user" | "assistant";
export type Status = "complete" | "streaming" | "stopped" | "error";

export type Message = {
  id: string;
  role: Role;
  content: string;
  status: Status;
  error?: string;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
};

export type ChatRequest = {
  messages: { role: Role; content: string }[];
  signal: AbortSignal;
};

/**
 * Module 5 seam. This placeholder yields no text and fails with a clear message.
 * Module 5 replaces it with the real streaming client (SSE from /api/v1/...).
 */
export async function* chatTransport(req: ChatRequest): AsyncGenerator<string> {
  void req;
  throw new Error("The AI engine is not connected yet. It arrives in Module 5.");
}

const aborters = new Map<string, AbortController>();
const newId = () => crypto.randomUUID();

type ChatState = {
  conversations: Record<string, Conversation>;
  send: (text: string, conversationId?: string) => string;
  editAndResend: (conversationId: string, messageId: string, text: string) => void;
  regenerate: (conversationId: string, assistantId: string) => void;
  stop: (assistantId: string) => void;
};

export const useChatStore = create<ChatState>()((set, get) => {
  const update = (cid: string, fn: (c: Conversation) => Conversation) =>
    set((s) =>
      s.conversations[cid]
        ? { conversations: { ...s.conversations, [cid]: fn(s.conversations[cid]) } }
        : s,
    );

  const patchMessage = (cid: string, mid: string, fn: (m: Message) => Message) =>
    update(cid, (c) => ({
      ...c,
      messages: c.messages.map((m) => (m.id === mid ? fn(m) : m)),
    }));

  async function generate(cid: string, assistantId: string) {
    const conv = get().conversations[cid];
    const idx = conv?.messages.findIndex((m) => m.id === assistantId) ?? -1;
    if (!conv || idx < 0) return;

    const history = conv.messages
      .slice(0, idx)
      .filter((m) => m.status !== "error")
      .map(({ role, content }) => ({ role, content }));

    const controller = new AbortController();
    aborters.set(assistantId, controller);

    try {
      for await (const chunk of chatTransport({ messages: history, signal: controller.signal })) {
        patchMessage(cid, assistantId, (m) => ({ ...m, content: m.content + chunk }));
      }
      patchMessage(cid, assistantId, (m) => ({
        ...m,
        status: controller.signal.aborted ? "stopped" : "complete",
      }));
    } catch (err) {
      const stopped = controller.signal.aborted;
      patchMessage(cid, assistantId, (m) => ({
        ...m,
        status: stopped ? "stopped" : "error",
        error: stopped
          ? undefined
          : err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
      }));
    } finally {
      aborters.delete(assistantId);
    }
  }

  // Appends a user turn and an empty streaming assistant message, then generates.
  const startTurn = (cid: string, title: string, messages: Message[]) => {
    const assistantId = newId();
    const assistant: Message = { id: assistantId, role: "assistant", content: "", status: "streaming" };
    set((s) => ({
      conversations: {
        ...s.conversations,
        [cid]: { id: cid, title, messages: [...messages, assistant], updatedAt: Date.now() },
      },
    }));
    void generate(cid, assistantId);
  };

  return {
    conversations: {},

    send: (text, conversationId) => {
      const cid = conversationId ?? newId();
      const existing = get().conversations[cid];
      const user: Message = { id: newId(), role: "user", content: text, status: "complete" };
      startTurn(cid, existing?.title ?? text.slice(0, 48), [...(existing?.messages ?? []), user]);
      return cid;
    },

    editAndResend: (cid, messageId, text) => {
      const conv = get().conversations[cid];
      const idx = conv?.messages.findIndex((m) => m.id === messageId) ?? -1;
      if (!conv || idx < 0) return;
      startTurn(cid, conv.title, [
        ...conv.messages.slice(0, idx),
        { ...conv.messages[idx], content: text },
      ]);
    },

    regenerate: (cid, assistantId) => {
      const conv = get().conversations[cid];
      const idx = conv?.messages.findIndex((m) => m.id === assistantId) ?? -1;
      if (!conv || idx < 0) return;
      startTurn(cid, conv.title, conv.messages.slice(0, idx));
    },

    stop: (assistantId) => aborters.get(assistantId)?.abort(),
  };
});
