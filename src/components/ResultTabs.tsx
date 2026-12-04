"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, ExternalLink, Info, Loader2, RefreshCw, XCircle } from "lucide-react";
import type { Analysis, Feasibility } from "@/lib/types";
import { ANCHOR_LABELS, PRICE_LABELS, cityById } from "@/lib/config";
import { isStrong } from "@/lib/scoring";

export function ScoreRing({ value, size = 92 }: { value: number; size?: number }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  const color = value >= 75 ? "#22c55e" : value >= 60 ? "#84cc16" : value >= 45 ? "#eab308" : "#ef4444";
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1f312b" strokeWidth={7} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        style={{ transition: "stroke-dashoffset .6s" }}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        className="rotate-90 fill-white text-2xl font-bold"
        style={{ transformOrigin: "center" }}
      >
        {value}
      </text>
    </svg>
  );
}

export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-line">
      <div className="bar-fill h-full rounded-full bg-brand transition-all" style={{ width: `${(value / max) * 100}%` }} />
    </div>
  );
}

export function ScoreTab({ a }: { a: Analysis }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl border border-line bg-panel2 p-4">
        <ScoreRing value={a.score.total} />
        <div>
          <div className="text-xs text-muted">مؤشر ملاءمة الموقع</div>
          <div className="text-xl font-bold">{a.score.grade}</div>
          <div className="mt-1 text-xs text-muted">
            <span className="num">{a.stats.competitorCount}</span> منافس ·{" "}
            <span className="num">{a.stats.avgRating?.toFixed(2) ?? "—"}★</span> ·{" "}
            <span className="num">{a.stats.totalReviews.toLocaleString("en-US")}</span> مراجعة
          </div>
        </div>
      </div>
      {a.score.components.map((c) => (
        <div key={c.key} className="space-y-1.5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-medium">{c.label}</span>
            <span className="num text-muted">
              {c.score} / {c.max}
            </span>
          </div>
          <Bar value={c.score} max={c.max} />
          <div className="flex justify-between gap-3 text-[11px] text-muted">
            <span>{c.detail}</span>
            <span className="shrink-0">{c.metric}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CompetitorsTab({
  a,
  selected,
  onSelect,
}: {
  a: Analysis;
  selected: string | null;
  onSelect: (id: string | null) => void;
}) {
  const [sort, setSort] = useState<"distance" | "rating" | "reviews">("reviews");
  const list = [...a.competitors].sort((x, y) =>
    sort === "distance"
      ? x.distanceM - y.distanceM
      : sort === "rating"
      ? (y.rating ?? 0) - (x.rating ?? 0)
      : (y.userRatingCount ?? 0) - (x.userRatingCount ?? 0)
  );
  const maxPrice = Math.max(1, ...a.stats.priceDistribution);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="منافس قوي" value={a.stats.strongCount} color="text-strong" />
        <Stat label="تقييم < 4.0" value={a.stats.weakCount} color="text-direct" />
        <Stat label="كثافة / كم²" value={a.stats.competitorDensityPerKm2} />
      </div>

      <div className="rounded-xl border border-line bg-panel2 p-3">
        <div className="mb-2 text-xs text-muted">
          توزيع مستويات الأسعار (<span className="num">{a.stats.priceCoverage.withPrice}/{a.stats.priceCoverage.total}</span> لديهم بيانات سعر)
        </div>
        <div className="flex h-16 items-end gap-2">
          {a.stats.priceDistribution.slice(1).map((n, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span className="num text-[10px] text-muted">{n}</span>
              <div className="w-full rounded-t bg-brand/70" style={{ height: `${(n / maxPrice) * 40 + 2}px` }} />
              <span className="text-[10px] text-muted">{PRICE_LABELS[i + 1]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        <span className="text-muted">ترتيب:</span>
        {(
          [
            ["reviews", "الأكثر مراجعة"],
            ["rating", "الأعلى تقييمًا"],
            ["distance", "الأقرب"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setSort(k)}
            className={`rounded px-2 py-0.5 ${sort === k ? "bg-brand/15 text-brand" : "text-muted hover:text-ink"}`}
          >
            {l}
          </button>
        ))}
      </div>

      <ul className="space-y-1.5">
        {list.map((p) => (
          <li
            key={p.id}
            onClick={() => onSelect(selected === p.id ? null : p.id)}
            className={`cursor-pointer rounded-lg border p-2.5 text-sm transition ${
              selected === p.id ? "border-brand bg-brand/10" : "border-line hover:border-muted"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-medium">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: isStrong(p) ? "var(--color-strong)" : "var(--color-direct)" }}
                  />
                  <span className="truncate">{p.name}</span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-muted">{p.address}</div>
              </div>
              <div className="shrink-0 text-left text-xs">
                <div className="num font-semibold text-gold">{p.rating?.toFixed(1) ?? "—"}★</div>
                <div className="num text-muted">{(p.userRatingCount ?? 0).toLocaleString("en-US")}</div>
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
              <span>
                <span className="num">{p.distanceM}</span> م
                {p.priceLevel != null && ` · ${PRICE_LABELS[p.priceLevel]}`}
              </span>
              {p.googleMapsUri && (
                <a
                  href={p.googleMapsUri}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 text-anchor hover:underline"
                >
                  خرائط جوجل <ExternalLink size={11} />
                </a>
              )}
            </div>
          </li>
        ))}
        {!list.length && <li className="text-sm text-muted">لا يوجد منافسون مباشرون في النطاق.</li>}
      </ul>
    </div>
  );
}

function Stat({ label, value, color = "text-white" }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="rounded-lg border border-line bg-panel2 py-2">
      <div className={`num text-lg font-bold ${color}`}>{value}</div>
      <div className="text-[10px] text-muted">{label}</div>
    </div>
  );
}

export function AccessTab({ a }: { a: Analysis }) {
  const c = a.score.components.find((x) => x.key === "access")!;
  const anchors = Object.entries(a.stats.anchorsByKind).sort((x, y) => y[1] - x[1]);
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line bg-panel2 p-4">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-medium">{c.label}</span>
          <span className="num text-muted">
            {c.score} / {c.max}
          </span>
        </div>
        <Bar value={c.score} max={c.max} />
        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-[11px] text-muted">القيادة إلى {cityById(a.city).hubName}</div>
            <div className="num font-semibold">{a.access.driveMinutesToCenter} min</div>
            <div className="text-[10px] text-muted">
              {a.access.driveSource === "routes" ? "Google Routes · مع حركة المرور" : "تقدير حسب المسافة"}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted">المسافة بالطريق</div>
            <div className="num font-semibold">{a.access.distanceToCenterKm} km</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">محطات النقل العام</div>
            <div className="num font-semibold">{a.access.transitCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">أقرب محطة</div>
            <div className="num font-semibold">{a.access.nearestTransitM != null ? `${a.access.nearestTransitM} m` : "—"}</div>
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 text-sm font-medium">مصادر الجذب التجاري في النطاق</div>
        <div className="space-y-1.5">
          {anchors.map(([k, n]) => (
            <div key={k} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-anchor" />
                {ANCHOR_LABELS[k as keyof typeof ANCHOR_LABELS]}
              </span>
              <span className="num text-muted">{n}</span>
            </div>
          ))}
          {!anchors.length && <div className="text-sm text-muted">لم تُرصد مصادر جذب.</div>}
        </div>
      </div>
    </div>
  );
}

const VERDICT = {
  go: { label: "موصى به", cls: "border-brand/40 bg-brand/10 text-brand", Icon: CheckCircle2 },
  caution: { label: "مشروط", cls: "border-gold/40 bg-gold/10 text-gold", Icon: AlertTriangle },
  no_go: { label: "غير موصى به", cls: "border-strong/40 bg-strong/10 text-red-300", Icon: XCircle },
};

export function FeasibilityTab({
  a,
  value,
  onLoaded,
}: {
  a: Analysis;
  value?: Feasibility;
  onLoaded: (f: Feasibility) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setNote(null);
    try {
      const res = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "feasibility", analysis: a }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onLoaded(json.data);
      setNote(json.warning ?? (json.source === "rules" ? "رد مبني على القواعد — أضف GEMINI_API_KEY لتحليل ذكي." : null));
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const requested = useRef<string | null>(null);
  useEffect(() => {
    if (value || requested.current === a.id) return;
    requested.current = a.id;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a.id]);

  if (loading || !value)
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-muted">
        <Loader2 size={16} className="animate-spin" /> يعد Gemini دراسة الجدوى المبدئية...
      </div>
    );

  const v = VERDICT[value.verdict] ?? VERDICT.caution;
  return (
    <div className="space-y-4 text-sm">
      <div className={`rounded-xl border p-3 ${v.cls}`}>
        <div className="flex items-center gap-2 font-semibold">
          <v.Icon size={16} /> {v.label}
        </div>
        <div className="mt-1 text-ink">{value.headline}</div>
      </div>
      <p className="leading-relaxed text-ink/90">{value.summary}</p>
      <Section title="الشريحة المستهدفة">{value.targetSegment}</Section>
      <Section title="التموضع المقترح">{value.positioning}</Section>
      <Section title="أفكار التميز">
        <ul className="list-disc space-y-1 ps-4">{value.differentiators.map((d, i) => <li key={i}>{d}</li>)}</ul>
      </Section>
      <Section title="تقديرات مالية (تقريبية)">
        <div className="space-y-1.5">
          {value.estimates.map((e, i) => (
            <div key={i} className="rounded-lg border border-line p-2">
              <div className="flex justify-between gap-2">
                <span>{e.item}</span>
                <span className="shrink-0 font-semibold text-gold">{e.range}</span>
              </div>
              <div className="text-[11px] text-muted">{e.note}</div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="المخاطر والمعالجة">
        <div className="space-y-1.5">
          {value.risks.map((r, i) => (
            <div key={i} className="rounded-lg border border-line p-2">
              <div className="text-red-300">{r.risk}</div>
              <div className="text-[12px] text-muted">← {r.mitigation}</div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="الخطوات التالية">
        <ol className="list-decimal space-y-1 ps-4">{value.nextSteps.map((d, i) => <li key={i}>{d}</li>)}</ol>
      </Section>
      {note && <div className="text-[11px] text-gold">{note}</div>}
      <button onClick={load} className="flex items-center gap-1.5 text-xs text-muted hover:text-ink">
        <RefreshCw size={12} /> إعادة التوليد
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-muted">{title}</div>
      <div>{children}</div>
    </div>
  );
}

export function DataSources({ a }: { a: Analysis }) {
  const live = a.mode === "live";
  const rows: [string, string, "ok" | "est" | "na"][] = [
    ["إحداثيات الموقع والمنافسين", live ? "بيانات موثقة · خرائط جوجل" : "بيانات تجريبية", live ? "ok" : "est"],
    ["التقييمات وعدد المراجعات", live ? "Google Places" : "بيانات تجريبية", live ? "ok" : "est"],
    ["تغطية مستويات الأسعار", `${a.stats.priceCoverage.withPrice}/${a.stats.priceCoverage.total}`, "ok"],
    ["زمن الوصول", a.access.driveSource === "routes" ? "Google Routes" : "تقديري", a.access.driveSource === "routes" ? "ok" : "est"],
    ["الإيجارات وتعداد المنشآت الرسمي", "غير متوفر في المصدر", "na"],
  ];
  return (
    <div className="mt-5 rounded-xl border border-line bg-panel2 p-3">
      <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
        <Info size={14} /> شفافية ومصادر البيانات
      </div>
      <div className="space-y-1.5 text-xs">
        {rows.map(([k, v, s]) => (
          <div key={k} className="flex items-center justify-between gap-2">
            <span className="text-muted">{k}</span>
            <span className={`flex items-center gap-1 ${s === "ok" ? "text-brand" : s === "est" ? "text-gold" : "text-muted"}`}>
              {s === "ok" ? <CheckCircle2 size={12} /> : s === "est" ? <AlertTriangle size={12} /> : <XCircle size={12} />}
              {v}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
