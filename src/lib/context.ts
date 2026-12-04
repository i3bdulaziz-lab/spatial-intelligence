// تحويل نتيجة التحليل لنص مختصر يُرسل للنموذج اللغوي كسياق موثّق
import type { Analysis } from "./types";
import { ANCHOR_LABELS, PRICE_LABELS, businessById, cityById } from "./config";

export function analysisContext(a: Analysis, maxCompetitors = 25): string {
  const s = a.stats;
  const comps = [...a.competitors]
    .sort((x, y) => (y.userRatingCount ?? 0) - (x.userRatingCount ?? 0))
    .slice(0, maxCompetitors)
    .map(
      (p) =>
        `- ${p.name} | ${p.rating ?? "—"}★ | ${p.userRatingCount ?? 0} مراجعة | ${
          p.priceLevel != null ? PRICE_LABELS[p.priceLevel] : "سعر غير متوفر"
        } | ${p.distanceM} م`
    )
    .join("\n");
  const anchors = Object.entries(s.anchorsByKind)
    .map(([k, n]) => `${ANCHOR_LABELS[k as keyof typeof ANCHOR_LABELS]}: ${n}`)
    .join("، ");

  return `## الموقع: ${a.label}
- المدينة: ${cityById(a.city).name} | النشاط: ${businessById(a.businessType).name} | نطاق البحث: ${a.radiusKm} كم
- الإحداثيات: ${a.center.lat.toFixed(5)}, ${a.center.lng.toFixed(5)}
- مصدر البيانات: ${a.mode === "live" ? "Google Places API (بيانات حية)" : "بيانات تجريبية (وضع العرض)"}

## الدرجة الإجمالية: ${a.score.total}/100 (${a.score.grade})
${a.score.components.map((c) => `- ${c.label}: ${c.score}/${c.max} — ${c.metric} — ${c.detail}`).join("\n")}

## مؤشرات المنافسة
- عدد المنافسين: ${s.competitorCount} (كثافة ${s.competitorDensityPerKm2}/كم²)
- متوسط التقييم الموزون: ${s.avgRating ?? "—"}★ | الانحراف المعياري: ${s.ratingStdDev ?? "—"}
- إجمالي المراجعات: ${s.totalReviews}
- منافسون أقوياء (≥4.4★ و100+ مراجعة): ${s.strongCount} | ضعفاء (<4.0★): ${s.weakCount}
- تغطية الأسعار: ${s.priceCoverage.withPrice}/${s.priceCoverage.total} | التوزيع: ${s.priceDistribution
    .map((n, i) => (n ? `${PRICE_LABELS[i]} ${n}` : ""))
    .filter(Boolean)
    .join("، ") || "—"}

## مصادر الجذب في النطاق
${anchors || "لا يوجد"}

## الوصول
- زمن القيادة إلى ${cityById(a.city).hubName}: ${a.access.driveMinutesToCenter} دقيقة (${
    a.access.driveSource === "routes" ? "Google Routes مع حركة المرور" : "تقدير"
  }) — ${a.access.distanceToCenterKm} كم
- محطات النقل العام: ${a.access.transitCount}${a.access.nearestTransitM != null ? ` (الأقرب ${a.access.nearestTransitM} م)` : ""}

## أبرز المنافسين (حسب عدد المراجعات)
${comps || "لا يوجد"}`;
}

export const ANALYST_SYSTEM = `أنت "محلل محور الذكي"، مستشار استراتيجي متخصص في تحليل المواقع التجارية والاستثمار في المملكة العربية السعودية.

قواعدك:
- اعتمد أولًا على البيانات الموثقة المرفقة في السياق، واذكر الأرقام منها بدقة (التقييمات، عدد المراجعات، الدرجات).
- افصل بوضوح بين ما هو "موثّق من البيانات" وما هو "تقدير أو معرفة عامة بالسوق السعودي". لا تخترع أرقامًا على أنها حقائق.
- الإيجارات وتكاليف التأسيس وأعداد السكان غير متوفرة في البيانات؛ إن ذكرتها فقدّمها كنطاقات تقديرية مع التنبيه.
- اكتب بالعربية الفصحى المبسطة، بأسلوب منظم: عناوين قصيرة، نقاط، وتوصية عملية في النهاية.
- كن مباشرًا وموجزًا، وركّز على ما يساعد صاحب القرار.
- إذا كانت البيانات تجريبية فنبّه لذلك باختصار.`;
