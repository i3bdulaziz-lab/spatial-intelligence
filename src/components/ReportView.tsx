"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import type { Analysis, ExecutiveSummary, Feasibility } from "@/lib/types";
import { PRICE_LABELS, businessById } from "@/lib/config";
import { Bar, ScoreRing } from "./ResultTabs";

export default function ReportView({ analysis, feasibility }: { analysis: Analysis | null; feasibility?: Feasibility }) {
  const [summary, setSummary] = useState<ExecutiveSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!analysis || loadedFor.current === analysis.id) return;
    loadedFor.current = analysis.id;
    setSummary(null);
    setLoading(true);
    fetch("/api/insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "executive", analysis }),
    })
      .then((r) => r.json())
      .then((j) => setSummary(j.data))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [analysis]);

  if (!analysis)
    return <div className="grid h-full place-items-center text-muted">حلّل موقعًا أولًا لعرض التقرير التنفيذي.</div>;

  const a = analysis;
  const top = [...a.competitors].sort((x, y) => (y.userRatingCount ?? 0) - (x.userRatingCount ?? 0)).slice(0, 10);

  return (
    <div className="print-area h-full overflow-auto">
      <div className="mx-auto max-w-3xl space-y-6 p-6 lg:p-10">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <div className="text-xs text-muted">محور للذكاء المكاني · تقرير تنفيذي</div>
            <h1 className="mt-1 text-2xl font-bold">{a.label}</h1>
            <div className="mt-1 text-sm text-muted">
              {businessById(a.businessType).name} · نطاق {a.radiusKm} كم ·{" "}
              {new Date(a.createdAt).toLocaleDateString("ar-SA-u-ca-gregory", { dateStyle: "long" })}
              {a.mode === "demo" && " · بيانات تجريبية"}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ScoreRing value={a.score.total} size={80} />
            <button
              onClick={() => window.print()}
              className="no-print flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-sm text-muted hover:text-ink"
            >
              <Printer size={14} /> طباعة / PDF
            </button>
          </div>
        </div>

        <section>
          <h2 className="mb-2 text-lg font-bold">الملخص التنفيذي</h2>
          {loading || !summary ? (
            <div className="flex items-center gap-2 text-sm text-muted">
              <Loader2 size={14} className="animate-spin" /> جارٍ إعداد الملخص...
            </div>
          ) : (
            <div className="space-y-3 text-[15px] leading-relaxed">
              <p className="font-semibold text-brand">{summary.headline}</p>
              {summary.paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <ul className="list-disc space-y-1 ps-5 text-sm">
                {summary.keyFindings.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ul>
              <div className="rounded-lg border border-brand/30 bg-brand/10 p-3 text-sm">
                <b>التوصية: </b>
                {summary.recommendation}
              </div>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">تفصيل الدرجة ({a.score.total}/100 — {a.score.grade})</h2>
          <div className="space-y-3">
            {a.score.components.map((c) => (
              <div key={c.key}>
                <div className="flex justify-between text-sm">
                  <span>{c.label}</span>
                  <span className="num">
                    {c.score}/{c.max}
                  </span>
                </div>
                <Bar value={c.score} max={c.max} />
                <div className="mt-0.5 text-xs text-muted">
                  {c.metric} — {c.detail}
                </div>
              </div>
            ))}
          </div>
        </section>

        {feasibility && (
          <section>
            <h2 className="mb-2 text-lg font-bold">دراسة الجدوى المبدئية</h2>
            <p className="text-sm">{feasibility.summary}</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {feasibility.estimates.map((e, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="py-2">{e.item}</td>
                    <td className="py-2 font-semibold">{e.range}</td>
                    <td className="py-2 text-xs text-muted">{e.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        <section>
          <h2 className="mb-2 text-lg font-bold">أبرز المنافسين</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-xs text-muted">
                <th className="py-2 text-start font-normal">الاسم</th>
                <th className="py-2 text-start font-normal">التقييم</th>
                <th className="py-2 text-start font-normal">المراجعات</th>
                <th className="py-2 text-start font-normal">السعر</th>
                <th className="py-2 text-start font-normal">المسافة</th>
              </tr>
            </thead>
            <tbody>
              {top.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-2">{p.name}</td>
                  <td className="num py-2 text-start">{p.rating?.toFixed(1) ?? "—"}</td>
                  <td className="num py-2 text-start">{(p.userRatingCount ?? 0).toLocaleString("en-US")}</td>
                  <td className="py-2">{p.priceLevel != null ? PRICE_LABELS[p.priceLevel] : "—"}</td>
                  <td className="num py-2 text-start">{p.distanceM} m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="border-t border-line pt-4 text-[11px] text-muted">
          المصادر: {a.mode === "live" ? "Google Places API، Google Routes API" : "بيانات تجريبية"}. الإيجارات وتكاليف التأسيس تقديرية
          ويجب التحقق منها ميدانيًا. هذا التقرير أداة مساعدة لاتخاذ القرار وليس استشارة استثمارية.
        </p>
      </div>
    </div>
  );
}
