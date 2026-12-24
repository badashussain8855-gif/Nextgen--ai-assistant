"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  ImagePlus,
  Mic,
  Paperclip,
  Pencil,
  RotateCcw,
  Square,
} from "lucide-react";
import { Button, Logo } from "@/components/ui";
import { cn, copyText } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { useChatStore, type Message } from "./store";

// Markdown and syntax highlighting load only when an assistant message has text.
const Markdown = dynamic(() => import("./markdown").then((m) => m.Markdown), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Loading…</p>,
});

// Real models are loaded from the server in Module 6.
const MODEL_OPTIONS = [{ id: "none", label: "No model connected" }];

const PROMPTS = [
  "Draft a short email to my team about a project update",
  "Explain a complex topic in simple terms",
  "Brainstorm names for a new product launch",
  "Review this code and suggest improvements",
];

export function ModelSelect({ className }: { className?: string }) {
  const model = useUiStore((s) => s.model);
  const setModel = useUiStore((s) => s.setModel);
  return (
    <label className={cn("relative inline-flex min-h-10 items-center", className)}>
      <span className="sr-only">Model</span>
      <select
        value={model}
        onChange={(e) => setModel(e.target.value)}
        className="min-h-10 max-w-48 cursor-pointer appearance-none truncate rounded-lg bg-transparent py-2 pl-2 pr-7 text-sm font-medium outline-none hover:bg-muted"
      >
        {MODEL_OPTIONS.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-4 text-muted-foreground" />
    </label>
  );
}

export function ChatScreen({ id }: { id?: string }) {
  const router = useRouter();
  const conv = useChatStore((s) => (id ? s.conversations[id] : undefined));
  const send = useChatStore((s) => s.send);
  const editAndResend = useChatStore((s) => s.editAndResend);
  const regenerate = useChatStore((s) => s.regenerate);
  const stop = useChatStore((s) => s.stop);
  const sendOnEnter = useUiStore((s) => s.sendOnEnter);

  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const messages = conv?.messages ?? [];
  const streamingMessage = messages.find((m) => m.status === "streaming");
  const last = messages[messages.length - 1];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: streamingMessage ? "auto" : "smooth" });
  }, [messages.length, last?.content.length, streamingMessage]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 192)}px`;
  }, [draft]);

  if (id && !conv) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center animate-fade-up">
        <h1 className="text-xl font-semibold">Conversation not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Chats live in memory for now, so a page reload clears them. Saved history arrives in Module 7.
        </p>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-medium text-accent-foreground"
        >
          Start a new chat
        </Link>
      </div>
    );
  }

  const submit = () => {
    const text = draft.trim();
    if (!text || streamingMessage) return;
    setDraft("");
    if (id) send(text, id);
    else router.push(`/chat/${send(text)}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !sendOnEnter) return;
    // Phones keep Enter as a new line; only desktop keyboards send on Enter.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    e.preventDefault();
    submit();
  };

  const stopCurrent = () => {
    if (streamingMessage) stop(streamingMessage.id);
  };

  const cid = id ?? "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {messages.length === 0 ? (
        <Welcome onPick={setDraft} />
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 md:px-6">
            {messages.map((m) => (
              <MessageItem
                key={m.id}
                message={m}
                onEdit={(text) => editAndResend(cid, m.id, text)}
                onRegenerate={() => regenerate(cid, m.id)}
              />
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="mx-auto w-full max-w-3xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:px-6"
      >
        <div className="rounded-2xl border border-border bg-surface shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-ring/40">
          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message ZENO AI"
            aria-label="Message ZENO AI"
            className="block max-h-48 w-full resize-none bg-transparent px-4 pt-3 text-base outline-none placeholder:text-muted-foreground"
          />
          <div className="flex items-center gap-1 px-2 pb-2">
            <Button disabled title="File uploads arrive in Module 9" aria-label="Attach file" className="size-10 px-0">
              <Paperclip className="size-5" />
            </Button>
            <Button disabled title="Image uploads arrive in Module 9" aria-label="Attach image" className="size-10 px-0">
              <ImagePlus className="size-5" />
            </Button>
            <ModelSelect />
            <div className="ml-auto flex items-center gap-1">
              <Button disabled title="Voice input arrives in Module 12" aria-label="Voice input" className="size-10 px-0">
                <Mic className="size-5" />
              </Button>
              {streamingMessage ? (
                <Button variant="primary" onClick={stopCurrent} aria-label="Stop generating" className="size-10 px-0">
                  <Square className="size-4 fill-current" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="primary"
                  disabled={!draft.trim()}
                  aria-label="Send message"
                  className="size-10 px-0"
                >
                  <ArrowUp className="size-5" />
                </Button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          ZENO AI can make mistakes. Check important information.
        </p>
      </form>
    </div>
  );
}

function Welcome({ onPick }: { onPick: (text: string) => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-4 py-10 text-center animate-fade-up">
      <div className="flex flex-col items-center gap-3">
        <Logo className="size-14" />
        <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
          What can ZENO AI help you with?
        </h1>
        <p className="text-sm text-muted-foreground">Intelligence Beyond Limits</p>
      </div>
      <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
        {PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPick(prompt)}
            className="min-h-14 rounded-xl border border-border bg-surface p-4 text-left text-sm transition-colors hover:bg-muted"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageItem({
  message,
  onEdit,
  onRegenerate,
}: {
  message: Message;
  onEdit: (text: string) => void;
  onRegenerate: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!(await copyText(message.content))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (message.role === "user") {
    if (editing) {
      return (
        <div className="ml-auto w-full max-w-[85%] animate-fade-up rounded-2xl border border-border bg-surface p-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            aria-label="Edit message"
            className="w-full resize-none bg-transparent p-2 text-base outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditing(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                const text = draft.trim();
                if (!text) return;
                onEdit(text);
                setEditing(false);
              }}
            >
              Save and send
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="group flex animate-fade-up flex-col items-end gap-1">
        <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-muted px-4 py-2.5 text-[15px] leading-relaxed">
          {message.content}
        </div>
        <div className="flex opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
          <Button
            aria-label="Edit message"
            className="size-9 px-0"
            onClick={() => {
              setDraft(message.content);
              setEditing(true);
            }}
          >
            <Pencil className="size-4" />
          </Button>
          <Button aria-label="Copy message" className="size-9 px-0" onClick={copy}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          </Button>
        </div>
      </div>
    );
  }

  const streaming = message.status === "streaming";

  return (
    <div className="flex animate-fade-up gap-3">
      <Logo className="mt-0.5 size-7" />
      <div className="min-w-0 flex-1">
        {message.content && <Markdown text={message.content} />}
        {streaming && !message.content && <TypingIndicator />}
        {streaming && message.content && <span className="caret" aria-hidden="true" />}
        {message.status === "stopped" && (
          <p className="mt-2 text-xs text-muted-foreground">Response stopped.</p>
        )}
        {message.status === "error" && (
          <p
            role="alert"
            className="mt-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400"
          >
            {message.error}
          </p>
        )}
        {!streaming && (
          <div className="mt-2 flex text-muted-foreground">
            <Button aria-label="Copy response" className="size-9 px-0" onClick={copy}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            </Button>
            <Button aria-label="Regenerate response" className="size-9 px-0" onClick={onRegenerate}>
              <RotateCcw className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div role="status" aria-label="ZENO AI is thinking" className="flex h-7 items-center gap-1.5">
      <span className="dot size-1.5 rounded-full bg-accent" />
      <span className="dot size-1.5 rounded-full bg-accent" style={{ animationDelay: "0.15s" }} />
      <span className="dot size-1.5 rounded-full bg-accent" style={{ animationDelay: "0.3s" }} />
    </div>
  );
}
