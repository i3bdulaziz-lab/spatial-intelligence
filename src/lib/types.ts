export type CityId = "riyadh"; // أضف مدنًا لاحقًا: | "jeddah" | "dammam"

export interface LatLng {
  lat: number;
  lng: number;
}

export type PlaceCategory = "competitor" | "anchor" | "transit";

export interface Place {
  id: string;
  name: string;
  location: LatLng;
  rating?: number;
  userRatingCount?: number;
  /** 0 = مجاني ... 4 = مرتفع جدًا */
  priceLevel?: number;
  types: string[];
  primaryType?: string;
  address?: string;
  googleMapsUri?: string;
  distanceM: number;
  category: PlaceCategory;
  /** نوع مصدر الجذب (مول، جامعة، ...) للأماكن من فئة anchor */
  anchorKind?: AnchorKind;
}

export type AnchorKind =
  | "mall"
  | "university"
  | "hospital"
  | "office"
  | "school"
  | "mosque"
  | "hotel"
  | "gov";

export interface ScoreComponent {
  key: "demand" | "saturation" | "quality_gap" | "validation" | "access";
  label: string;
  score: number;
  max: number;
  detail: string;
  metric: string;
}

export interface Stats {
  competitorCount: number;
  avgRating: number | null;
  ratingStdDev: number | null;
  totalReviews: number;
  strongCount: number;
  weakCount: number;
  priceCoverage: { withPrice: number; total: number };
  priceDistribution: number[]; // index = priceLevel 0..4
  competitorDensityPerKm2: number;
  anchorsByKind: Partial<Record<AnchorKind, number>>;
}

export interface Access {
  driveMinutesToCenter: number;
  driveSource: "routes" | "estimate";
  distanceToCenterKm: number;
  transitCount: number;
  nearestTransitM: number | null;
}

export interface Analysis {
  id: string;
  label: string;
  city: CityId;
  businessType: string;
  radiusKm: number;
  center: LatLng;
  competitors: Place[];
  anchors: Place[];
  transit: Place[];
  score: { total: number; grade: string; components: ScoreComponent[] };
  stats: Stats;
  access: Access;
  mode: "live" | "demo";
  warnings: string[];
  createdAt: string;
}

export interface AnalyzeRequest {
  city: CityId;
  businessType: string;
  radiusKm: number;
  neighborhood?: string;
  query?: string;
  point?: LatLng;
}

export interface Feasibility {
  verdict: "go" | "caution" | "no_go";
  headline: string;
  summary: string;
  targetSegment: string;
  positioning: string;
  differentiators: string[];
  risks: { risk: string; mitigation: string }[];
  estimates: { item: string; range: string; note: string }[];
  nextSteps: string[];
}

export interface ExecutiveSummary {
  headline: string;
  paragraphs: string[];
  keyFindings: string[];
  recommendation: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
