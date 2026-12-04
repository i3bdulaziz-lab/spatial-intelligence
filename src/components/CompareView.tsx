"use client";

import { Trophy, Trash2 } from "lucide-react";
import type { Analysis } from "@/lib/types";
import { businessById } from "@/lib/config";
import { Bar, ScoreRing } from "./ResultTabs";

interface Props {
  items: Analysis[];
  activeId?: string;
  onOpen: (a: Analysis) => void;
  onRemove: (id: string) => void;
}

export default function CompareView({ items, activeId, onOpen, onRemove }: Props) {
  if (!items.length)
    return (
      <div className="grid h-full place-items-center p-8 text-center text-muted">
        <div>
          <div className="mb-2 text-lg text-ink">لا توجد مواقع للمقارنة بعد</div>
          حلّل موقعًا ثم اضغط «أضف للمقارنة». يمكنك مقارنة حتى 4 مواقع.
        </div>
      </div>
    );

  const best = items.reduce((b, a) => (a.score.total > b.score.total ? a : b));
  const keys = items[0].score.components.map((c) => ({ key: c.key, label: c.label, max: c.max }));
  const rows: { label: string; get: (a: Analysis) => number | null; fmt?: (n: number) => string; higherBetter: boolean }[] = [
    { label: "عدد المنافسين", get: (a) => a.stats.competitorCount, higherBetter: false },
    { label: "منافسون أقوياء", get: (a) => a.stats.strongCount, higherBetter: false },
    { label: "متوسط تقييم المنافسين", get: (a) => a.stats.avgRating, fmt: (n) => n.toFixed(2) + "★", higherBetter: false },
    { label: "إجمالي المراجعات", get: (a) => a.stats.totalReviews, fmt: (n) => n.toLocaleString("en-US"), higherBetter: true },
    { label: "مصادر الجذب", get: (a) => a.anchors.length, higherBetter: true },
    { label: "زمن الوصول للمركز (د)", get: (a) => a.access.driveMinutesToCenter, higherBetter: false },
  ];

  const bestIdx = (vals: (number | null)[], higher: boolean) => {
    const nums = vals.filter((v): v is number => v != null);
    if (nums.length < 2) return -1;
    const target = higher ? Math.max(...nums) : Math.min(...nums);
    return vals.indexOf(target);
  };

  return (
    <div className="h-full overflow-auto p-4 lg:p-6">
      <div className="mb-4 flex items-center gap-2 rounded-xl border border-brand/30 bg-brand/10 p-3 text-sm">
        <Trophy size={18} className="text-gold" />
        الأفضل حسب المؤشر: <b>{best.label}</b> بدرجة <span className="num font-bold">{best.score.total}</span>/100
      </div>

      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="bg-panel">
              <th className="w-48 p-3 text-start font-normal text-muted">المؤشر</th>
              {items.map((a) => (
                <th key={a.id} className={`p-3 text-start ${a.id === activeId ? "bg-brand/5" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <button onClick={() => onOpen(a)} className="text-start hover:text-brand">
                      <div className="font-bold">{a.label}</div>
                      <div className="text-[11px] font-normal text-muted">
                        {businessById(a.businessType).name} · {a.radiusKm} كم
                      </div>
                    </button>
                    <button onClick={() => onRemove(a.id)} className="text-muted hover:text-strong" aria-label="حذف">
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="mt-2">
                    <ScoreRing value={a.score.total} size={64} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => {
              const vals = items.map((a) => a.score.components.find((c) => c.key === k.key)?.score ?? 0);
              const bi = bestIdx(vals, true);
              return (
                <tr key={k.key} className="border-t border-line">
                  <td className="p-3 text-muted">{k.label}</td>
                  {vals.map((v, i) => (
                    <td key={i} className="p-3">
                      <div className={`num mb-1 text-xs ${i === bi ? "font-bold text-brand" : ""}`}>
                        {v} / {k.max}
                      </div>
                      <Bar value={v} max={k.max} />
                    </td>
                  ))}
                </tr>
              );
            })}
            {rows.map((r) => {
              const vals = items.map(r.get);
              const bi = bestIdx(vals, r.higherBetter);
              return (
                <tr key={r.label} className="border-t border-line">
                  <td className="p-3 text-muted">{r.label}</td>
                  {vals.map((v, i) => (
                    <td key={i} className={`num p-3 text-start ${i === bi ? "font-bold text-brand" : ""}`}>
                      {v == null ? "—" : r.fmt ? r.fmt(v) : v}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[11px] text-muted">
        اللون الأخضر يشير لأفضل قيمة في كل صف. انتبه: انخفاض متوسط تقييم المنافسين يعني فرصة تميز أكبر. اسأل المحلل الذكي «قارن بين المواقع» لقراءة أعمق.
      </p>
    </div>
  );
}
