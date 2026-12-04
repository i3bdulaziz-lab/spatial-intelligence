// بيانات تجريبية حتمية (نفس الموقع ⇒ نفس النتائج) تُستخدم عند غياب مفتاح Google.
import type { AnchorKind, LatLng, Place } from "./types";
import { haversineM, offset } from "./geo";

function seedFrom(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const ch of parts.join("|")) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAME_PARTS: Record<string, [string[], string[]]> = {
  restaurant: [["مطعم", "مشويات", "مطبخ", "بيت"], ["الريف", "النخيل", "السرايا", "الشام", "الديرة", "أصايل", "البيك الذهبي", "ليالي", "الضيافة", "سما", "تنور", "نجد"]],
  cafe: [["مقهى", "كافيه", "محمصة", "قهوة"], ["رواق", "مسار", "حبة", "ركن", "سحاب", "أوج", "بن", "جادة", "ظل", "لمسة"]],
  default: [["مركز", "متجر", "بيت", "دار"], ["الأمل", "النخبة", "الريادة", "التميز", "الواحة", "الفجر", "الأفق", "الرواد", "المدينة", "الياقوت"]],
};

const ANCHOR_NAMES: Record<AnchorKind, string[]> = {
  mall: ["مجمع تجاري", "بلازا", "سنتر", "مول"],
  university: ["جامعة", "كلية"],
  hospital: ["مستشفى", "مجمع طبي"],
  hotel: ["فندق", "شقق فندقية"],
  office: ["برج مكاتب", "مقر شركة", "مجمع أعمال"],
  gov: ["فرع وزارة", "بلدية", "أمانة"],
  school: ["مدرسة", "مدارس أهلية"],
  mosque: ["جامع", "مسجد"],
};

export function mockPlaces(center: LatLng, radiusM: number, businessId: string, businessName: string) {
  const r = rng(seedFrom(center.lat.toFixed(3), center.lng.toFixed(3), businessId));
  const randIn = () => {
    const d = Math.sqrt(r()) * radiusM * 0.97;
    const loc = offset(center, d, r() * Math.PI * 2);
    return { loc, dist: haversineM(center, loc) };
  };
  const normal = () => {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const [pre, suf] = NAME_PARTS[businessId] ?? NAME_PARTS.default;
  const areaFactor = (radiusM / 1500) ** 2;

  const nComp = Math.max(4, Math.min(40, Math.round((14 + r() * 26) * areaFactor)));
  const competitors: Place[] = Array.from({ length: nComp }, (_, i) => {
    const { loc, dist } = randIn();
    const rating = Math.max(2.5, Math.min(4.9, 4.05 + normal() * 0.45));
    const reviews = Math.round(Math.exp(4.6 + normal() * 1.3));
    const hasPrice = r() < 0.7;
    return {
      id: `demo-c-${i}`,
      name: `${pre[Math.floor(r() * pre.length)]} ${suf[Math.floor(r() * suf.length)]}${r() < 0.3 ? " " + (i + 1) : ""}`,
      location: loc,
      rating: Math.round(rating * 10) / 10,
      userRatingCount: reviews,
      priceLevel: hasPrice ? 1 + Math.floor(r() * 3) : undefined,
      types: [businessId],
      primaryType: businessId,
      address: `${businessName} · بيانات تجريبية`,
      distanceM: Math.round(dist),
      category: "competitor",
    };
  });

  const kinds: AnchorKind[] = ["mall", "university", "hospital", "hotel", "office", "gov", "school", "mosque"];
  const kindWeights = [0.07, 0.04, 0.06, 0.06, 0.2, 0.05, 0.22, 0.3];
  const nAnch = Math.max(3, Math.round((10 + r() * 22) * areaFactor));
  const anchors: Place[] = Array.from({ length: Math.min(nAnch, 60) }, (_, i) => {
    let x = r(), k = 0;
    while (k < kinds.length - 1 && x > kindWeights[k]) x -= kindWeights[k++];
    const kind = kinds[k];
    const { loc, dist } = randIn();
    const names = ANCHOR_NAMES[kind];
    return {
      id: `demo-a-${i}`,
      name: `${names[Math.floor(r() * names.length)]} ${suf[Math.floor(r() * suf.length)]}`,
      location: loc,
      types: [kind],
      distanceM: Math.round(dist),
      category: "anchor",
      anchorKind: kind,
    };
  });

  const nTransit = Math.round(r() * 6 * areaFactor);
  const transit: Place[] = Array.from({ length: nTransit }, (_, i) => {
    const { loc, dist } = randIn();
    return {
      id: `demo-t-${i}`,
      name: `محطة حافلات ${i + 1}`,
      location: loc,
      types: ["bus_station"],
      distanceM: Math.round(dist),
      category: "transit",
    };
  });

  return { competitors, anchors, transit };
}
