import type { Access, AnchorKind, Place, ScoreComponent, Stats } from "./types";
import { ANCHOR_LABELS, ANCHOR_WEIGHTS } from "./config";
import { clamp, round1 } from "./geo";

/** منافس قوي: تقييم ≥ 4.4 مع 100 مراجعة على الأقل */
export const isStrong = (p: Place) => (p.rating ?? 0) >= 4.4 && (p.userRatingCount ?? 0) >= 100;
/** منافس ضعيف: تقييم أقل من 4.0 */
export const isWeak = (p: Place) => p.rating != null && p.rating < 4.0;

export function computeStats(competitors: Place[], anchors: Place[], radiusKm: number): Stats {
  const rated = competitors.filter((p) => p.rating != null && (p.userRatingCount ?? 0) > 0);
  const totalReviews = rated.reduce((s, p) => s + (p.userRatingCount ?? 0), 0);
  // متوسط موزون بعدد المراجعات (يقلل أثر المحلات بمراجعات قليلة)
  const avg = totalReviews
    ? rated.reduce((s, p) => s + p.rating! * (p.userRatingCount ?? 0), 0) / totalReviews
    : null;
  const mean = rated.length ? rated.reduce((s, p) => s + p.rating!, 0) / rated.length : null;
  const std =
    rated.length > 1 && mean != null
      ? Math.sqrt(rated.reduce((s, p) => s + (p.rating! - mean) ** 2, 0) / (rated.length - 1))
      : null;

  const priceDistribution = [0, 0, 0, 0, 0];
  let withPrice = 0;
  for (const p of competitors) {
    if (p.priceLevel != null) {
      priceDistribution[p.priceLevel]++;
      withPrice++;
    }
  }

  const anchorsByKind: Partial<Record<AnchorKind, number>> = {};
  for (const a of anchors) if (a.anchorKind) anchorsByKind[a.anchorKind] = (anchorsByKind[a.anchorKind] ?? 0) + 1;

  const area = Math.PI * radiusKm ** 2;
  return {
    competitorCount: competitors.length,
    avgRating: avg != null ? Math.round(avg * 100) / 100 : null,
    ratingStdDev: std != null ? Math.round(std * 100) / 100 : null,
    totalReviews,
    strongCount: competitors.filter(isStrong).length,
    weakCount: competitors.filter(isWeak).length,
    priceCoverage: { withPrice, total: competitors.length },
    priceDistribution,
    competitorDensityPerKm2: round1(competitors.length / area),
    anchorsByKind,
  };
}

export function computeScore(stats: Stats, access: Access, radiusKm: number) {
  const area = Math.PI * radiusKm ** 2;
  const components: ScoreComponent[] = [];

  // 1) الطلب — كثافة مصادر الجذب الموزونة
  const demandPts = (Object.entries(stats.anchorsByKind) as [AnchorKind, number][]).reduce(
    (s, [k, n]) => s + ANCHOR_WEIGHTS[k] * n,
    0
  );
  const demandDensity = demandPts / area;
  const topAnchors = (Object.entries(stats.anchorsByKind) as [AnchorKind, number][])
    .sort((a, b) => b[1] * ANCHOR_WEIGHTS[b[0]] - a[1] * ANCHOR_WEIGHTS[a[0]])
    .slice(0, 3)
    .map(([k, n]) => `${n} ${ANCHOR_LABELS[k]}`)
    .join("، ");
  components.push({
    key: "demand",
    label: "قوة الطلب ومصادر الجذب",
    max: 25,
    score: round1(25 * (1 - Math.exp(-demandDensity / 4))),
    metric: `${round1(demandDensity)} نقطة جذب موزونة / كم²`,
    detail: topAnchors ? `أبرز مصادر الجذب: ${topAnchors}` : "لم تُرصد مصادر جذب واضحة في النطاق",
  });

  // 2) التشبع — كثافة المنافسين مقارنة بالطلب
  const pressure = stats.competitorCount / Math.max(1, demandPts);
  const satScore = 20 * (0.6 * Math.exp(-stats.competitorDensityPerKm2 / 6) + 0.4 * Math.exp(-pressure / 1.2));
  components.push({
    key: "saturation",
    label: "مستوى التشبع التنافسي",
    max: 20,
    score: round1(satScore),
    metric: `${stats.competitorDensityPerKm2} منافس / كم²`,
    detail: `${stats.competitorCount} منافس، منهم ${stats.strongCount} قوي (≥4.4★ و100+ مراجعة)`,
  });

  // 3) فجوة الجودة — فرصة التميز
  let gap: number;
  let gapDetail: string;
  if (stats.avgRating == null) {
    gap = 0.75;
    gapDetail = "لا توجد تقييمات كافية — سوق غير مختبر (فرصة مع مخاطرة)";
  } else {
    const ratingGap = clamp((4.6 - stats.avgRating) / 0.8);
    const weakShare = stats.competitorCount ? stats.weakCount / stats.competitorCount : 0;
    const spread = clamp((stats.ratingStdDev ?? 0) / 0.6);
    gap = 0.5 * ratingGap + 0.3 * clamp(weakShare * 2) + 0.2 * spread;
    gapDetail = `${stats.weakCount} منافس بتقييم أقل من 4.0، وتباين التقييمات ${stats.ratingStdDev ?? "—"}`;
  }
  components.push({
    key: "quality_gap",
    label: "فجوة الجودة وفرصة التميز",
    max: 25,
    score: round1(25 * gap),
    metric: stats.avgRating != null ? `متوسط التقييم ${stats.avgRating.toFixed(2)}★` : "—",
    detail: gapDetail,
  });

  // 4) إثبات السوق — حجم المراجعات دليل على وجود طلب فعلي
  components.push({
    key: "validation",
    label: "إثبات الطلب في السوق",
    max: 15,
    score: round1(15 * (1 - Math.exp(-stats.totalReviews / 3000))),
    metric: `${stats.totalReviews.toLocaleString("en-US")} مراجعة موثقة`,
    detail: "إجمالي مراجعات المنافسين في النطاق كمؤشر على حركة العملاء",
  });

  // 5) سهولة الوصول
  const transitPart = 7 * (1 - Math.exp(-access.transitCount / 3));
  const drivePart = 8 * clamp((40 - access.driveMinutesToCenter) / 30);
  components.push({
    key: "access",
    label: "سهولة الوصول والربط المروري",
    max: 15,
    score: round1(transitPart + drivePart),
    metric: `${access.driveMinutesToCenter.toFixed(1)} دقيقة للمركز`,
    detail: `${access.transitCount} محطة نقل عام في النطاق${access.driveSource === "estimate" ? " (زمن القيادة تقديري)" : ""}`,
  });

  const total = Math.round(components.reduce((s, c) => s + c.score, 0));
  const grade = total >= 75 ? "ممتاز" : total >= 60 ? "جيد" : total >= 45 ? "متوسط" : "ضعيف";
  return { total, grade, components };
}
