"use client";

import { useCallback, useEffect, useState } from "react";
import type { Analysis, AnalyzeRequest, ChatMessage, CityId, Feasibility, LatLng } from "@/lib/types";
import { cityById } from "@/lib/config";
import Header, { type View } from "./Header";
import ControlPanel from "./ControlPanel";
import MapView from "./MapView";
import ChatPanel from "./ChatPanel";
import CompareView from "./CompareView";
import ReportView from "./ReportView";

const COMPARE_KEY = "mihwar.comparison.v1";
const MAX_COMPARE = 4;

export default function App({ mapsKey, mapId }: { mapsKey: string; mapId: string }) {
  const [view, setView] = useState<View>("analyze");
  const [city, setCity] = useState<CityId>("riyadh");
  const [businessType, setBusinessType] = useState("restaurant");
  const [radiusKm, setRadiusKm] = useState(1.5);
  const [neighborhood, setNeighborhood] = useState<string | null>("حي الملقا");
  const [query, setQuery] = useState("");

  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<Analysis[]>([]);
  const [feasibility, setFeasibility] = useState<Record<string, Feasibility>>({});

  const [chatOpen, setChatOpen] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COMPARE_KEY);
      if (raw) setComparison(JSON.parse(raw));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(comparison));
    } catch {}
  }, [comparison]);

  const analyze = useCallback(
    async (extra?: { point?: LatLng }) => {
      setLoading(true);
      setError(null);
      const body: AnalyzeRequest = {
        city,
        businessType,
        radiusKm,
        ...(extra?.point
          ? { point: extra.point }
          : neighborhood
          ? { neighborhood }
          : query.trim()
          ? { query }
          : {}),
      };
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "خطأ غير معروف");
        setAnalysis(data as Analysis);
        setSelectedPlace(null);
        setView("analyze");
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [city, businessType, radiusKm, neighborhood, query]
  );

  const inComparison = !!analysis && comparison.some((c) => c.id === analysis.id);
  const toggleCompare = () => {
    if (!analysis) return;
    setComparison((list) =>
      list.some((c) => c.id === analysis.id)
        ? list.filter((c) => c.id !== analysis.id)
        : [...list, analysis].slice(-MAX_COMPARE)
    );
  };

  const mapCenter = analysis?.center ?? cityById(city).neighborhoods.find((n) => n.name === neighborhood)?.center ?? cityById(city).hub;

  return (
    <div className="flex h-dvh flex-col">
      <Header
        view={view}
        setView={setView}
        compareCount={comparison.length}
        chatOpen={chatOpen}
        toggleChat={() => setChatOpen((o) => !o)}
        canExport={!!analysis}
        onExport={() => {
          setView("report");
          setTimeout(() => window.print(), 400);
        }}
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <ControlPanel
          city={city}
          setCity={(c) => {
            setCity(c);
            setNeighborhood(cityById(c).neighborhoods[0]?.name ?? null);
          }}
          businessType={businessType}
          setBusinessType={setBusinessType}
          radiusKm={radiusKm}
          setRadiusKm={setRadiusKm}
          neighborhood={neighborhood}
          setNeighborhood={setNeighborhood}
          query={query}
          setQuery={setQuery}
          onAnalyze={() => analyze()}
          loading={loading}
          error={error}
          analysis={analysis}
          inComparison={inComparison}
          toggleCompare={toggleCompare}
          onReport={() => setView("report")}
          feasibility={analysis ? feasibility[analysis.id] : undefined}
          setFeasibility={(f) => analysis && setFeasibility((m) => ({ ...m, [analysis.id]: f }))}
          selectedPlace={selectedPlace}
          setSelectedPlace={setSelectedPlace}
        />

        <main className="relative min-h-[420px] flex-1 lg:min-h-0">
          {view === "analyze" && (
            <MapView
              apiKey={mapsKey}
              mapId={mapId}
              center={mapCenter}
              analysis={analysis}
              radiusKm={radiusKm}
              loading={loading}
              selectedPlace={selectedPlace}
              setSelectedPlace={setSelectedPlace}
              onPick={(p) => analyze({ point: p })}
            />
          )}
          {view === "compare" && (
            <CompareView
              items={comparison}
              activeId={analysis?.id}
              onOpen={(a) => {
                setAnalysis(a);
                setView("analyze");
              }}
              onRemove={(id) => setComparison((l) => l.filter((c) => c.id !== id))}
            />
          )}
          {view === "report" && <ReportView analysis={analysis} feasibility={analysis ? feasibility[analysis.id] : undefined} />}
        </main>

        {chatOpen && (
          <ChatPanel
            analysis={analysis}
            comparison={comparison}
            messages={messages}
            setMessages={setMessages}
            onClose={() => setChatOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
