"use client";

import { useState } from "react";
import { Check, FileText, Loader2, MapPin, Plus, Search } from "lucide-react";
import { BUSINESS_TYPES, CITIES, RADII_KM, businessById, cityById } from "@/lib/config";
import type { Analysis, CityId, Feasibility } from "@/lib/types";
import { ScoreTab, CompetitorsTab, AccessTab, FeasibilityTab, DataSources } from "./ResultTabs";

interface Props {
  city: CityId;
  setCity: (c: CityId) => void;
  businessType: string;
  setBusinessType: (b: string) => void;
  radiusKm: number;
  setRadiusKm: (r: number) => void;
  neighborhood: string | null;
  setNeighborhood: (n: string | null) => void;
  query: string;
  setQuery: (q: string) => void;
  onAnalyze: () => void;
  loading: boolean;
  error: string | null;
  analysis: Analysis | null;
  inComparison: boolean;
  toggleCompare: () => void;
  onReport: () => void;
  feasibility?: Feasibility;
  setFeasibility: (f: Feasibility) => void;
  selectedPlace: string | null;
  setSelectedPlace: (id: string | null) => void;
}

type Tab = "score" | "competitors" | "access" | "feasibility";

const label = "mb-1.5 block text-xs text-muted";
const select =
  "w-full appearance-none rounded-lg border border-line bg-panel2 px-3 py-2 text-sm outline-none focus:border-brand";

export default function ControlPanel(p: Props) {
  const [tab, setTab] = useState<Tab>("score");
  const city = cityById(p.city);

  return (
    <aside className="no-print flex w-full shrink-0 flex-col overflow-y-auto border-line bg-panel lg:w-[400px] lg:border-e">
      <div className="space-y-4 p-4">
        {CITIES.length > 1 && <div>
          <span className={label}>المدينة</span>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-panel2 p-1">
            {CITIES.map((c) => (
              <button
                key={c.id}
                onClick={() => p.setCity(c.id)}
                className={`rounded-md py-1.5 text-sm transition ${
                  p.city === c.id ? "bg-brand font-medium text-black" : "text-muted hover:text-ink"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className={label}>نوع النشاط التجاري</span>
            <select className={select} value={p.businessType} onChange={(e) => p.setBusinessType(e.target.value)}>
              {BUSINESS_TYPES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={label}>نطاق البحث</span>
            <select className={select} value={p.radiusKm} onChange={(e) => p.setRadiusKm(Number(e.target.value))}>
              {RADII_KM.map((r) => (
                <option key={r} value={r}>
                  {r} كم
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <span className={label}>الحي أو الموقع</span>
          <div className="relative">
            <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={p.neighborhood ?? p.query}
              onChange={(e) => {
                p.setNeighborhood(null);
                p.setQuery(e.target.value);
              }}
              onKeyDown={(e) => e.key === "Enter" && p.onAnalyze()}
              placeholder="اكتب اسم حي أو شارع أو معلم..."
              className="w-full rounded-lg border border-line bg-panel2 py-2 ps-9 pe-3 text-sm outline-none focus:border-brand"
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {city.neighborhoods.map((n) => (
              <button
                key={n.name}
                onClick={() => {
                  p.setNeighborhood(n.name);
                  p.setQuery("");
                }}
                className={`rounded-md border px-2.5 py-1 text-xs transition ${
                  p.neighborhood === n.name
                    ? "border-brand bg-brand/15 text-brand"
                    : "border-line text-muted hover:border-muted hover:text-ink"
                }`}
              >
                {n.name}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">أو اضغط على أي نقطة في الخريطة لتحليلها مباشرة.</p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={p.onAnalyze}
            disabled={p.loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-semibold text-black transition hover:bg-brand/90 disabled:opacity-60"
          >
            {p.loading ? <Loader2 size={16} className="animate-spin" /> : <MapPin size={16} />}
            {p.loading ? "جارٍ التحليل..." : "تحليل الموقع الآن"}
          </button>
          <button
            onClick={p.toggleCompare}
            disabled={!p.analysis}
            className={`flex items-center gap-1.5 rounded-lg border px-3 text-sm transition disabled:opacity-40 ${
              p.inComparison ? "border-brand text-brand" : "border-line text-muted hover:text-ink"
            }`}
          >
            {p.inComparison ? <Check size={15} /> : <Plus size={15} />}
            {p.inComparison ? "مضاف للمقارنة" : "أضف للمقارنة"}
          </button>
        </div>

        {p.error && <div className="rounded-lg border border-strong/40 bg-strong/10 p-3 text-sm text-red-300">{p.error}</div>}
      </div>

      {p.analysis ? (
        <div className="border-t border-line">
          <div className="flex items-start justify-between gap-2 p-4 pb-3">
            <div>
              <h2 className="font-bold">{p.analysis.label}</h2>
              <p className="text-xs text-muted">
                {businessById(p.analysis.businessType).name} · <span className="num">{p.analysis.radiusKm}</span> كم
                {p.analysis.mode === "demo" && (
                  <span className="ms-2 rounded bg-gold/15 px-1.5 py-0.5 text-[10px] text-gold">بيانات تجريبية</span>
                )}
              </p>
            </div>
            <button
              onClick={p.onReport}
              className="flex shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs text-muted hover:text-ink"
            >
              <FileText size={13} />
              التقرير التنفيذي
            </button>
          </div>

          <div className="mx-4 grid grid-cols-4 rounded-lg border border-line bg-panel2 p-1 text-xs">
            {(
              [
                ["score", "التقييم"],
                ["competitors", "المنافسون"],
                ["access", "الوصول"],
                ["feasibility", "الجدوى AI"],
              ] as [Tab, string][]
            ).map(([k, l]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`rounded-md py-1.5 transition ${tab === k ? "bg-brand font-medium text-black" : "text-muted hover:text-ink"}`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="p-4">
            {tab === "score" && <ScoreTab a={p.analysis} />}
            {tab === "competitors" && (
              <CompetitorsTab a={p.analysis} selected={p.selectedPlace} onSelect={p.setSelectedPlace} />
            )}
            {tab === "access" && <AccessTab a={p.analysis} />}
            {tab === "feasibility" && (
              <FeasibilityTab a={p.analysis} value={p.feasibility} onLoaded={p.setFeasibility} />
            )}
            <DataSources a={p.analysis} />
            {p.analysis.warnings.length > 0 && (
              <details className="mt-3 text-xs text-muted">
                <summary className="cursor-pointer text-gold">تنبيهات ({p.analysis.warnings.length})</summary>
                <ul className="mt-2 list-disc space-y-1 ps-4">
                  {p.analysis.warnings.map((w, i) => (
                    <li key={i} className="break-words">
                      {w}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>
      ) : (
        <div className="m-4 rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
          اختر النشاط والحي (أو انقر على الخريطة)، ثم اضغط «تحليل الموقع الآن».
        </div>
      )}
    </aside>
  );
}
