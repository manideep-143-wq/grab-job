"use client";

import { useEffect, useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { timeAgo } from "@/lib/format-client";

interface ChatMessage {
  id: string;
  jobId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderInitials: string;
  body: string;
  createdAt: string;
}

export function JobChatDrawer({
  jobId,
  jobTitle,
  open,
  onClose,
}: {
  jobId: string | null;
  jobTitle: string;
  open: boolean;
  onClose: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open || !jobId) return;
    fetch(`/api/v1/messages?jobId=${encodeURIComponent(jobId)}`)
      .then((r) => r.json())
      .then((d) => setMessages(d.messages ?? []))
      .catch(() => {});
  }, [open, jobId]);

  if (!open || !jobId) return null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch("/api/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, body: text }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setMessages((prev) => [...prev, data.message]);
        setText("");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">Job Chat</p>
              <p className="text-xs text-slate-500 truncate">{jobTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5 bg-slate-50/60">
          {messages.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              No messages yet. Coordinate shift details or deliverables here.
            </div>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  {m.senderInitials}
                </div>
                <div className="flex-1 rounded-2xl rounded-tl-sm bg-white p-3 shadow-card border border-slate-100">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-slate-900">
                      {m.senderName}{" "}
                      <span className="text-[10px] font-medium text-indigo-600 uppercase">
                        {m.senderRole === "VERIFIER" ? "TL" : m.senderRole}
                      </span>
                    </span>
                    <span className="text-[10px] text-slate-400">{timeAgo(m.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{m.body}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2 border-t bg-white p-4">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a quick message..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
