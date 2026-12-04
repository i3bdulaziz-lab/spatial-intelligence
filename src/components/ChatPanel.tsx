"use client";

import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import type { Analysis, ChatMessage } from "@/lib/types";

interface Props {
  analysis: Analysis | null;
  comparison: Analysis[];
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onClose: () => void;
}

const SUGGESTIONS = [
  "ما هي أبرز فجوة جودة لدى المنافسين في هذا الموقع؟",
  "هل الموقع مناسب للاستثمار؟ ولماذا؟",
  "ما الشريحة المستهدفة الأنسب والتموضع المقترح؟",
  "قارن هذا الموقع بالمواقع في قائمة المقارنة",
];

export default function ChatPanel({ analysis, comparison, messages, setMessages, onClose }: Props) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", content: q }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, analysis, comparison }),
      });
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: acc }]);
      }
    } catch (e) {
      setMessages([...next, { role: "assistant", content: `⚠️ حدث خطأ: ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="no-print flex h-[70dvh] w-full shrink-0 flex-col border-line bg-panel lg:h-auto lg:w-[390px] lg:border-s">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <div className="grid size-9 place-items-center rounded-lg bg-gold/15 text-gold">
          <Sparkles size={18} />
        </div>
        <div className="flex-1">
          <div className="font-bold">محلل محور الذكي</div>
          <div className="text-[11px] text-gold">Gemini AI · تقدير استراتيجي</div>
        </div>
        <button onClick={onClose} className="text-muted hover:text-ink" aria-label="إغلاق">
          <X size={18} />
        </button>
      </div>
      <div className="flex justify-between border-b border-line px-4 py-2 text-[11px] text-muted">
        <span>
          الموقع النشط: {analysis ? `${analysis.label} (${analysis.score.total}/100)` : "—"}
        </span>
        <span className="text-brand">
          <span className="num">{comparison.length}</span> للمقارنة
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {!messages.length && (
          <div className="space-y-2">
            <p className="text-sm text-muted">
              اسألني عن الموقع، المنافسين، فرص التميز، أو قارن بين الأحياء. أعتمد على البيانات الموثقة من التحليل.
            </p>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                disabled={!analysis}
                onClick={() => send(s)}
                className="block w-full rounded-lg border border-line px-3 py-2 text-start text-sm text-ink/90 transition hover:border-brand disabled:opacity-40"
              >
                {s}
              </button>
            ))}
            {!analysis && <p className="text-[11px] text-gold">حلّل موقعًا أولًا لتفعيل الأسئلة.</p>}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ms-8 rounded-2xl rounded-ss-sm bg-brand px-3.5 py-2 text-sm font-medium text-black">
              {m.content}
            </div>
          ) : (
            <div key={i} className="md me-4 rounded-2xl rounded-se-sm border border-line bg-panel2 px-3.5 py-2.5 text-[13px] leading-relaxed">
              {m.content ? (
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              ) : (
                <Loader2 size={16} className="animate-spin text-muted" />
              )}
            </div>
          )
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2 border-t border-line p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="اكتب سؤالك المكاني هنا..."
          className="flex-1 rounded-lg border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-brand"
        />
        <button
          disabled={busy || !input.trim()}
          className="grid size-10 place-items-center rounded-lg bg-brand text-black disabled:opacity-40"
          aria-label="إرسال"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} className="-scale-x-100" />}
        </button>
      </form>
    </aside>
  );
}
