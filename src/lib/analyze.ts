import "server-only";
import type { Access, Analysis, AnalyzeRequest, LatLng, Place } from "./types";
import { ANCHOR_GROUPS, TRANSIT_TYPES, businessById, cityById } from "./config";
import { driveMinutes, geocodeText, googleKey, priceToNumber, searchNearby, type RawPlace } from "./google";
import { mockPlaces } from "./mock";
import { haversineM } from "./geo";
import { computeScore, computeStats } from "./scoring";

function toPlace(raw: RawPlace, center: LatLng, category: Place["category"]): Place | null {
  if (!raw.location) return null;
  const location = { lat: raw.location.latitude, lng: raw.location.longitude };
  return {
    id: raw.id,
    name: raw.displayName?.text ?? "—",
    location,
    rating: raw.rating,
    userRatingCount: raw.userRatingCount,
    priceLevel: priceToNumber(raw.priceLevel),
    types: raw.types ?? [],
    primaryType: raw.primaryType,
    address: raw.shortFormattedAddress,
    googleMapsUri: raw.googleMapsUri,
    distanceM: Math.round(haversineM(center, location)),
    category,
  };
}

function dedupe(list: Place[]): Place[] {
  const seen = new Set<string>();
  return list.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

async function safe<T>(p: Promise<T>, fallback: T, warnings: string[], label: string): Promise<T> {
  try {
    return await p;
  } catch (e) {
    console.error(label, e);
    warnings.push(`${label}: ${(e as Error).message.slice(0, 160)}`);
    return fallback;
  }
}

export async function runAnalysis(req: AnalyzeRequest): Promise<Analysis> {
  const city = cityById(req.city);
  const business = businessById(req.businessType);
  const radiusKm = Math.min(5, Math.max(0.3, req.radiusKm));
  const radiusM = radiusKm * 1000;
  const live = !!googleKey();
  const warnings: string[] = [];

  // 1) تحديد مركز التحليل
  let center: LatLng = city.hub;
  let label = city.name;
  if (req.point) {
    center = req.point;
    label = `نقطة مخصصة (${req.point.lat.toFixed(4)}, ${req.point.lng.toFixed(4)})`;
  } else if (req.neighborhood) {
    const n = city.neighborhoods.find((x) => x.name === req.neighborhood);
    if (n) {
      center = n.center;
      label = n.name;
    }
  } else if (req.query?.trim()) {
    const q = req.query.trim();
    if (live) {
      const g = await safe(geocodeText(`${q} ${city.name}`, city.hub), null, warnings, "تحديد الموقع");
      if (g) {
        center = g.location;
        label = q;
      } else warnings.push(`لم يتم العثور على "${q}" — تم استخدام مركز المدينة`);
    } else {
      const n = city.neighborhoods.find((x) => x.name.includes(q.replace(/^حي\s*/, "")));
      if (n) {
        center = n.center;
        label = n.name;
      } else warnings.push(`البحث الحر يحتاج مفتاح Google — تم استخدام مركز المدينة`);
    }
  }

  // 2) جمع البيانات
  let competitors: Place[], anchors: Place[], transit: Place[];
  if (live) {
    const [byPop, byDist, anchorLists, transitRaw] = await Promise.all([
      safe(searchNearby(center, radiusM, business.placeTypes, "POPULARITY"), [], warnings, "المنافسون"),
      safe(searchNearby(center, radiusM, business.placeTypes, "DISTANCE"), [], warnings, "المنافسون (الأقرب)"),
      Promise.all(
        ANCHOR_GROUPS.map((g) =>
          safe(searchNearby(center, radiusM, g.types, "POPULARITY"), [], warnings, "مصادر الجذب").then((list) =>
            list.map((r) => {
              const p = toPlace(r, center, "anchor");
              if (p) p.anchorKind = g.kindOf(r.types ?? []);
              return p;
            })
          )
        )
      ),
      safe(searchNearby(center, radiusM, TRANSIT_TYPES, "DISTANCE"), [], warnings, "النقل العام"),
    ]);
    competitors = dedupe([...byPop, ...byDist].map((r) => toPlace(r, center, "competitor")).filter((p): p is Place => !!p));
    anchors = dedupe(anchorLists.flat().filter((p): p is Place => !!p));
    transit = dedupe(transitRaw.map((r) => toPlace(r, center, "transit")).filter((p): p is Place => !!p));
  } else {
    ({ competitors, anchors, transit } = mockPlaces(center, radiusM, business.id, business.name));
  }
  competitors.sort((a, b) => a.distanceM - b.distanceM);

  // 3) الوصول
  const straightKm = haversineM(center, city.hub) / 1000;
  let access: Access = {
    // تقدير: معامل التفاف 1.35 وسرعة متوسطة 38 كم/س + دقيقتين
    driveMinutesToCenter: Math.round(((straightKm * 1.35) / 38) * 60 * 10 + 20) / 10,
    driveSource: "estimate",
    distanceToCenterKm: Math.round(straightKm * 1.35 * 10) / 10,
    transitCount: transit.length,
    nearestTransitM: transit.length ? Math.min(...transit.map((t) => t.distanceM)) : null,
  };
  if (live) {
    const route = await safe(driveMinutes(center, city.hub).then((r) => r), null, warnings, "Routes API");
    if (route) {
      access = {
        ...access,
        driveMinutesToCenter: Math.round(route.minutes * 10) / 10,
        distanceToCenterKm: Math.round(route.km * 10) / 10,
        driveSource: "routes",
      };
    }
  }

  // 4) الحساب
  const stats = computeStats(competitors, anchors, radiusKm);
  const score = computeScore(stats, access, radiusKm);

  return {
    id: `${req.city}-${business.id}-${center.lat.toFixed(4)}-${center.lng.toFixed(4)}-${radiusKm}`,
    label: `${label} - ${city.name}`.replace(` - ${city.name} - ${city.name}`, ` - ${city.name}`),
    city: req.city,
    businessType: business.id,
    radiusKm,
    center,
    competitors,
    anchors,
    transit,
    score,
    stats,
    access,
    mode: live ? "live" : "demo",
    warnings,
    createdAt: new Date().toISOString(),
  };
}
