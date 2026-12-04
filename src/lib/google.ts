import "server-only";
import type { LatLng } from "./types";

const PLACES_BASE = "https://places.googleapis.com/v1";
const ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";

export const googleKey = () => process.env.GOOGLE_MAPS_API_KEY?.trim() || "";

export interface RawPlace {
  id: string;
  displayName?: { text: string };
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  types?: string[];
  primaryType?: string;
  shortFormattedAddress?: string;
  googleMapsUri?: string;
  businessStatus?: string;
}

const PLACE_FIELDS = [
  "id",
  "displayName",
  "location",
  "rating",
  "userRatingCount",
  "priceLevel",
  "types",
  "primaryType",
  "shortFormattedAddress",
  "googleMapsUri",
  "businessStatus",
];

const PRICE_MAP: Record<string, number> = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};
export const priceToNumber = (p?: string) => (p && p in PRICE_MAP ? PRICE_MAP[p] : undefined);

async function placesPost<T>(path: string, body: unknown, fields: string): Promise<T> {
  const res = await fetch(`${PLACES_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": googleKey(),
      "X-Goog-FieldMask": fields,
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Places ${path} ${res.status}: ${text.slice(0, 300)}`);
  }
  return res.json() as Promise<T>;
}

/** Nearby Search (New) — حد أقصى 20 نتيجة لكل طلب */
export async function searchNearby(
  center: LatLng,
  radiusM: number,
  includedTypes: string[],
  rankPreference: "POPULARITY" | "DISTANCE" = "POPULARITY"
): Promise<RawPlace[]> {
  const data = await placesPost<{ places?: RawPlace[] }>(
    "/places:searchNearby",
    {
      includedTypes,
      maxResultCount: 20,
      rankPreference,
      languageCode: "ar",
      regionCode: "SA",
      locationRestriction: {
        circle: { center: { latitude: center.lat, longitude: center.lng }, radius: radiusM },
      },
    },
    PLACE_FIELDS.map((f) => `places.${f}`).join(",")
  );
  return (data.places ?? []).filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY");
}

/** Text Search (New) — نستخدمه لتحويل اسم الحي أو العنوان لإحداثيات */
export async function geocodeText(query: string, bias: LatLng): Promise<{ name: string; location: LatLng } | null> {
  const data = await placesPost<{ places?: RawPlace[] }>(
    "/places:searchText",
    {
      textQuery: query,
      languageCode: "ar",
      regionCode: "SA",
      pageSize: 1,
      locationBias: {
        circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 50000 },
      },
    },
    "places.displayName,places.location"
  );
  const p = data.places?.[0];
  if (!p?.location) return null;
  return {
    name: p.displayName?.text ?? query,
    location: { lat: p.location.latitude, lng: p.location.longitude },
  };
}

/** Routes API — زمن القيادة الفعلي مع حركة المرور */
export async function driveMinutes(from: LatLng, to: LatLng): Promise<{ minutes: number; km: number }> {
  const res = await fetch(ROUTES_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": googleKey(),
      "X-Goog-FieldMask": "routes.duration,routes.distanceMeters",
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: from.lat, longitude: from.lng } } },
      destination: { location: { latLng: { latitude: to.lat, longitude: to.lng } } },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_AWARE",
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Routes ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { routes?: { duration?: string; distanceMeters?: number }[] };
  const r = data.routes?.[0];
  if (!r?.duration) throw new Error("Routes: no route");
  return { minutes: parseInt(r.duration, 10) / 60, km: (r.distanceMeters ?? 0) / 1000 };
}
