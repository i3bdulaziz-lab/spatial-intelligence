"use client";

import { Download, FileText, GitCompare, MapPinned, Sparkles } from "lucide-react";

export type View = "analyze" | "compare" | "report";

interface Props {
  view: View;
  setView: (v: View) => void;
  compareCount: number;
  chatOpen: boolean;
  toggleChat: () => void;
  canExport: boolean;
  onExport: () => void;
}

export default function Header({ view, setView, compareCount, chatOpen, toggleChat, canExport, onExport }: Props) {
  const tab = (v: View, label: string, Icon: typeof MapPinned, extra?: React.ReactNode) => (
    <button
      onClick={() => setView(v)}
      className={`flex items-center gap-1.5 border-b-2 px-1 py-4 text-sm transition ${
        view === v ? "border-brand text-white" : "border-transparent text-muted hover:text-ink"
      }`}
    >
      <Icon size={15} />
      {label}
      {extra}
    </button>
  );

  return (
    <header className="no-print flex shrink-0 items-center gap-6 overflow-x-auto border-b border-line bg-panel px-4">
      <div className="flex shrink-0 items-center gap-2 py-3">
        <div className="grid size-8 place-items-center rounded-lg bg-brand/15 text-brand">
          <MapPinned size={18} />
        </div>
        <span className="text-base font-bold">محور للذكاء المكاني</span>
      </div>

      <nav className="flex shrink-0 items-center gap-5">
        {tab("analyze", "تحليل المواقع", MapPinned)}
        {tab(
          "compare",
          "المقارنة",
          GitCompare,
          <span className="num rounded-full bg-brand/15 px-1.5 text-xs text-brand">{compareCount}</span>
        )}
        {tab("report", "التقرير التنفيذي", FileText)}
        <button
          onClick={toggleChat}
          className={`flex items-center gap-1.5 border-b-2 px-1 py-4 text-sm transition ${
            chatOpen ? "border-gold text-gold" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          <Sparkles size={15} />
          المحلل الذكي
        </button>
      </nav>

      <div className="ms-auto shrink-0">
        <button
          disabled={!canExport}
          onClick={onExport}
          className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-black transition hover:bg-brand/90 disabled:opacity-40"
        >
          <Download size={15} />
          تصدير التقرير
        </button>
      </div>
    </header>
  );
}
