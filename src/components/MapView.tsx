"use client";

import { useEffect, useMemo, useState } from "react";
import {
  APIProvider,
  AdvancedMarker,
  Circle,
  ColorScheme,
  InfoWindow,
  Map,
  useMap,
  type MapMouseEvent,
} from "@vis.gl/react-google-maps";
import { Layers, Loader2, MousePointerClick } from "lucide-react";
import type { Analysis, LatLng, Place } from "@/lib/types";
import { ANCHOR_LABELS, PRICE_LABELS } from "@/lib/config";
import { isStrong } from "@/lib/scoring";
import { offset } from "@/lib/geo";

interface Props {
  apiKey: string;
  mapId: string;
  center: LatLng;
  analysis: Analysis | null;
  radiusKm: number;
  loading: boolean;
  selectedPlace: string | null;
  setSelectedPlace: (id: string | null) => void;
  onPick: (p: LatLng) => void;
}

const COLORS = {
  target: "#22c55e",
  strong: "#ef4444",
  direct: "#f59e0b",
  anchor: "#38bdf8",
  transit: "#a78bfa",
};

const colorOf = (p: Place) =>
  p.category === "anchor" ? COLORS.anchor : p.category === "transit" ? COLORS.transit : isStrong(p) ? COLORS.strong : COLORS.direct;

type MapType = "roadmap" | "satellite" | "hybrid";

export default function MapView(props: Props) {
  const places = useMemo(
    () => (props.analysis ? [...props.analysis.anchors, ...props.analysis.transit, ...props.analysis.competitors] : []),
    [props.analysis]
  );

  return (
    <div className="absolute inset-0">
      {props.apiKey ? <GoogleMapImpl {...props} places={places} /> : <FallbackMap {...props} places={places} />}

      {props.loading && (
        <div className="absolute inset-0 grid place-items-center bg-bg/50 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-2 text-sm">
            <Loader2 size={16} className="animate-spin text-brand" /> جارٍ جمع البيانات وتحليل الموقع...
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-center gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-line bg-panel/90 px-3 py-1.5 text-[11px] text-muted backdrop-blur">
          <Legend color={COLORS.target} label="الموقع المستهدف" />
          <Legend color={COLORS.strong} label="منافس قوي (≥4.4★)" />
          <Legend color={COLORS.direct} label="منافس مباشر" />
          <Legend color={COLORS.anchor} label="محفز جذب تجاري" />
          <Legend color={COLORS.transit} label="نقل عام" />
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-line bg-panel/90 px-3 py-1.5 text-[11px] text-muted backdrop-blur">
          <MousePointerClick size={12} /> انقر على الخريطة لتحليل أي نقطة فورًا
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

/* ---------------------------- Google Maps ---------------------------- */

function GoogleMapImpl(props: Props & { places: Place[] }) {
  const [mapType, setMapType] = useState<MapType>("roadmap");
  const radius = (props.analysis?.radiusKm ?? props.radiusKm) * 1000;
  const selected = props.places.find((p) => p.id === props.selectedPlace);

  return (
    <APIProvider apiKey={props.apiKey} language="ar" region="SA">
      <Map
        mapId={props.mapId}
        defaultCenter={props.center}
        defaultZoom={14}
        mapTypeId={mapType}
        colorScheme={ColorScheme.DARK}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        clickableIcons={false}
        onClick={(e: MapMouseEvent) => {
          const ll = e.detail.latLng;
          if (ll) props.onPick({ lat: ll.lat, lng: ll.lng });
        }}
        className="h-full w-full"
      >
        <Recenter center={props.center} radiusM={radius} />
        <Circle
          center={props.center}
          radius={radius}
          strokeColor={COLORS.target}
          strokeOpacity={0.9}
          strokeWeight={2}
          fillColor={COLORS.target}
          fillOpacity={0.06}
          clickable={false}
        />
        <AdvancedMarker position={props.center} zIndex={1000}>
          <div className="grid size-9 place-items-center rounded-full border-2 border-white bg-brand shadow-lg shadow-brand/40">
            <div className="size-2.5 rounded-full bg-white" />
          </div>
        </AdvancedMarker>
        {props.places.map((p) => (
          <AdvancedMarker
            key={p.id}
            position={p.location}
            onClick={() => props.setSelectedPlace(p.id)}
            zIndex={p.category === "competitor" ? (isStrong(p) ? 500 : 400) : 100}
          >
            <div
              className="rounded-full border-2 border-white/80 shadow"
              style={{
                background: colorOf(p),
                width: p.id === props.selectedPlace ? 18 : p.category === "competitor" ? 13 : 10,
                height: p.id === props.selectedPlace ? 18 : p.category === "competitor" ? 13 : 10,
              }}
            />
          </AdvancedMarker>
        ))}
        {selected && (
          <InfoWindow position={selected.location} onCloseClick={() => props.setSelectedPlace(null)} pixelOffset={[0, -10]}>
            <PlaceCard p={selected} />
          </InfoWindow>
        )}
      </Map>

      <div className="absolute end-3 top-3 flex items-center gap-1 rounded-lg border border-line bg-panel/90 p-1 text-xs backdrop-blur">
        <Layers size={14} className="mx-1 text-muted" />
        {(
          [
            ["roadmap", "خريطة"],
            ["satellite", "أقمار صناعية"],
            ["hybrid", "هجين"],
          ] as [MapType, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setMapType(k)}
            className={`rounded-md px-2.5 py-1 ${mapType === k ? "bg-brand text-black" : "text-muted hover:text-ink"}`}
          >
            {l}
          </button>
        ))}
      </div>
    </APIProvider>
  );
}

function Recenter({ center, radiusM }: { center: LatLng; radiusM: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const ne = offset(center, radiusM * 1.45, Math.PI / 4);
    const sw = offset(center, radiusM * 1.45, (5 * Math.PI) / 4);
    map.fitBounds({ north: ne.lat, east: ne.lng, south: sw.lat, west: sw.lng }, 0);
  }, [map, center.lat, center.lng, radiusM]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function PlaceCard({ p }: { p: Place }) {
  return (
    <div dir="rtl" className="min-w-44 font-sans text-[13px] text-gray-900">
      <div className="font-bold">{p.name}</div>
      {p.category === "competitor" ? (
        <div className="mt-1 text-gray-700">
          {p.rating?.toFixed(1) ?? "—"}★ · {(p.userRatingCount ?? 0).toLocaleString("en-US")} مراجعة
          {p.priceLevel != null && ` · ${PRICE_LABELS[p.priceLevel]}`}
        </div>
      ) : (
        <div className="mt-1 text-gray-700">{p.anchorKind ? ANCHOR_LABELS[p.anchorKind] : "نقل عام"}</div>
      )}
      <div className="text-gray-500">{p.distanceM} م من الموقع</div>
      {p.googleMapsUri && (
        <a href={p.googleMapsUri} target="_blank" rel="noreferrer" className="text-blue-600 underline">
          فتح في خرائط جوجل
        </a>
      )}
    </div>
  );
}

/* ----------------------- خريطة بديلة بدون مفتاح ----------------------- */

function FallbackMap(props: Props & { places: Place[] }) {
  const size = 1000;
  const radiusM = (props.analysis?.radiusKm ?? props.radiusKm) * 1000;
  const viewM = radiusM * 1.35;
  const project = (p: LatLng) => {
    const dx = (p.lng - props.center.lng) * 111320 * Math.cos((props.center.lat * Math.PI) / 180);
    const dy = (p.lat - props.center.lat) * 111320;
    return { x: size / 2 + (dx / viewM) * (size / 2), y: size / 2 - (dy / viewM) * (size / 2) };
  };
  const unproject = (x: number, y: number): LatLng => {
    const dx = ((x - size / 2) / (size / 2)) * viewM;
    const dy = (-(y - size / 2) / (size / 2)) * viewM;
    return {
      lat: props.center.lat + dy / 111320,
      lng: props.center.lng + dx / (111320 * Math.cos((props.center.lat * Math.PI) / 180)),
    };
  };
  const r = (radiusM / viewM) * (size / 2);
  const selected = props.places.find((p) => p.id === props.selectedPlace);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0c1714]">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full cursor-crosshair"
        onClick={(e) => {
          const svg = e.currentTarget;
          const pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
          props.onPick(unproject(loc.x, loc.y));
        }}
      >
        <defs>
          <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#16251f" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x={-size} y={-size} width={size * 3} height={size * 3} fill="url(#grid)" />
        <circle cx={size / 2} cy={size / 2} r={r} fill={COLORS.target} fillOpacity={0.06} stroke={COLORS.target} strokeWidth={2} />
        <circle cx={size / 2} cy={size / 2} r={r / 2} fill="none" stroke="#1f3a31" strokeDasharray="6 6" />
        {props.places.map((p) => {
          const { x, y } = project(p.location);
          const sel = p.id === props.selectedPlace;
          return (
            <circle
              key={p.id}
              cx={x}
              cy={y}
              r={sel ? 13 : p.category === "competitor" ? 8 : 6}
              fill={colorOf(p)}
              stroke="#fff"
              strokeOpacity={0.8}
              strokeWidth={2}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                props.setSelectedPlace(p.id);
              }}
            />
          );
        })}
        <circle cx={size / 2} cy={size / 2} r={14} fill={COLORS.target} stroke="#fff" strokeWidth={3} />
      </svg>

      {selected && (
        <div className="absolute end-3 top-3 rounded-lg bg-white p-3 shadow-xl">
          <button className="absolute start-2 top-1 text-gray-400" onClick={() => props.setSelectedPlace(null)}>
            ×
          </button>
          <PlaceCard p={selected} />
        </div>
      )}
      <div className="absolute start-3 top-3 max-w-xs rounded-lg border border-gold/30 bg-panel/90 px-3 py-2 text-[11px] text-gold">
        عرض مبسط — أضف <code className="num">NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> لعرض خرائط جوجل.
      </div>
    </div>
  );
}
