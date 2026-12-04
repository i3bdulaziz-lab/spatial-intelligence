import type { AnchorKind, CityId, LatLng } from "./types";

export interface Neighborhood {
  name: string;
  center: LatLng;
}

export interface City {
  id: CityId;
  name: string;
  /** نقطة مرجعية لمركز النشاط في المدينة (لحساب زمن الوصول) */
  hub: LatLng;
  hubName: string;
  neighborhoods: Neighborhood[];
}

// الإحداثيات تقريبية لمراكز الأحياء — عدّلها أو أضف أحياء حسب حاجتك.
// مبدئيًا: الرياض فقط. لإضافة مدينة، أضف عنصرًا جديدًا هنا بنفس الشكل (وأضف معرّفها في CityId).
export const CITIES: City[] = [
  {
    id: "riyadh",
    name: "الرياض",
    hub: { lat: 24.7114, lng: 46.6744 },
    hubName: "برج المملكة",
    neighborhoods: [
      { name: "حي الملقا", center: { lat: 24.8127, lng: 46.6102 } },
      { name: "حي العليا", center: { lat: 24.695, lng: 46.685 } },
      { name: "حي الياسمين", center: { lat: 24.825, lng: 46.645 } },
      { name: "حي حطين", center: { lat: 24.762, lng: 46.602 } },
      { name: "حي النرجس", center: { lat: 24.838, lng: 46.675 } },
      { name: "حي السليمانية", center: { lat: 24.705, lng: 46.7 } },
      { name: "حي الصحافة", center: { lat: 24.805, lng: 46.638 } },
      { name: "حي الربيع", center: { lat: 24.792, lng: 46.66 } },
      { name: "حي الورود", center: { lat: 24.72, lng: 46.675 } },
      { name: "حي الروضة", center: { lat: 24.735, lng: 46.772 } },
      { name: "حي قرطبة", center: { lat: 24.79, lng: 46.735 } },
      { name: "حي الملز", center: { lat: 24.665, lng: 46.735 } },
      { name: "حي الرمال", center: { lat: 24.86, lng: 46.83 } },
      { name: "حي ظهرة لبن", center: { lat: 24.635, lng: 46.55 } },
      { name: "حي العارض", center: { lat: 24.87, lng: 46.6 } },
      { name: "حي النخيل", center: { lat: 24.745, lng: 46.635 } },
    ],
  },
];

export const cityById = (id: CityId) => CITIES.find((c) => c.id === id)!;

export interface BusinessType {
  id: string;
  name: string;
  /** أنواع Google Places (New) — Table A */
  placeTypes: string[];
}

export const BUSINESS_TYPES: BusinessType[] = [
  { id: "restaurant", name: "مطعم", placeTypes: ["restaurant"] },
  { id: "cafe", name: "مقهى", placeTypes: ["cafe", "coffee_shop"] },
  { id: "bakery", name: "مخبز وحلويات", placeTypes: ["bakery", "dessert_shop"] },
  { id: "pharmacy", name: "صيدلية", placeTypes: ["pharmacy"] },
  { id: "gym", name: "نادي رياضي", placeTypes: ["gym", "fitness_center"] },
  { id: "salon", name: "صالون تجميل", placeTypes: ["beauty_salon", "hair_salon"] },
  { id: "barber", name: "حلاق", placeTypes: ["barber_shop"] },
  { id: "grocery", name: "سوبرماركت وبقالة", placeTypes: ["supermarket", "grocery_store"] },
  { id: "laundry", name: "مغسلة ملابس", placeTypes: ["laundry"] },
  { id: "clinic", name: "عيادة", placeTypes: ["doctor", "dentist"] },
  { id: "clothing", name: "متجر ملابس", placeTypes: ["clothing_store"] },
  { id: "car_wash", name: "مغسلة سيارات", placeTypes: ["car_wash"] },
];

export const businessById = (id: string) =>
  BUSINESS_TYPES.find((b) => b.id === id) ?? BUSINESS_TYPES[0];

export const RADII_KM = [0.5, 1, 1.5, 2, 3];

/** مجموعات مصادر الجذب — كل مجموعة استعلام مستقل (حد Google = 20 نتيجة لكل استعلام) */
export const ANCHOR_GROUPS: { types: string[]; kindOf: (t: string[]) => AnchorKind }[] = [
  {
    types: ["shopping_mall", "university", "hospital", "corporate_office", "hotel", "local_government_office"],
    kindOf: (t) =>
      t.includes("shopping_mall")
        ? "mall"
        : t.includes("university")
        ? "university"
        : t.includes("hospital")
        ? "hospital"
        : t.includes("hotel")
        ? "hotel"
        : t.includes("local_government_office")
        ? "gov"
        : "office",
  },
  { types: ["school", "primary_school", "secondary_school"], kindOf: () => "school" },
  { types: ["mosque"], kindOf: () => "mosque" },
];

export const TRANSIT_TYPES = ["bus_station", "subway_station", "train_station", "transit_station", "light_rail_station"];

export const ANCHOR_WEIGHTS: Record<AnchorKind, number> = {
  mall: 5,
  university: 4,
  hospital: 4,
  hotel: 2.5,
  office: 2,
  gov: 2,
  school: 1.5,
  mosque: 1,
};

export const ANCHOR_LABELS: Record<AnchorKind, string> = {
  mall: "مراكز تسوق",
  university: "جامعات",
  hospital: "مستشفيات",
  hotel: "فنادق",
  office: "مكاتب وشركات",
  gov: "جهات حكومية",
  school: "مدارس",
  mosque: "مساجد",
};

export const PRICE_LABELS = ["مجاني", "اقتصادي", "متوسط", "مرتفع", "فاخر"];
