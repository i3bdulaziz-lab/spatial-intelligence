// ردود مبنية على قواعد ثابتة — تُستخدم عند غياب مفتاح Gemini حتى يبقى التطبيق قابلًا للتجربة.
import type { Analysis, ExecutiveSummary, Feasibility } from "./types";
import { businessById } from "./config";

const NOTE = "\n\n> ℹ️ هذا رد آلي مبني على القواعد لأن مفتاح Gemini غير مضاف. أضف `GEMINI_API_KEY` في ملف `.env.local` للحصول على تحليل ذكي كامل.";

const comp = (a: Analysis, key: string) => a.score.components.find((c) => c.key === key)!;

export function fallbackChat(a: Analysis | null, question: string): string {
  if (!a) return "حلّل موقعًا أولًا من اللوحة الجانبية، ثم اسألني عنه." + NOTE;
  const s = a.stats;
  const strongest = comp(a, "quality_gap");
  const top = [...a.competitors].sort((x, y) => (y.userRatingCount ?? 0) - (x.userRatingCount ?? 0)).slice(0, 3);
  const weak = a.competitors.filter((p) => p.rating != null && p.rating < 4).slice(0, 3);
  return `### قراءة سريعة لـ ${a.label}
سؤالك: «${question}»

**الدرجة الإجمالية:** ${a.score.total}/100 (${a.score.grade})

- **المنافسة:** ${s.competitorCount} منافس، متوسط التقييم ${s.avgRating ?? "—"}★ على ${s.totalReviews.toLocaleString("en-US")} مراجعة.
- **فجوة الجودة:** ${strongest.score}/${strongest.max} — ${strongest.detail}.
- **الأقوى حضورًا:** ${top.map((p) => `${p.name} (${p.rating ?? "—"}★، ${p.userRatingCount ?? 0} مراجعة)`).join("، ") || "—"}.
${weak.length ? `- **منافسون بتقييم منخفض:** ${weak.map((p) => `${p.name} (${p.rating}★)`).join("، ")} — فرصة لاستقطاب عملائهم بتجربة أفضل.` : ""}
- **الوصول:** ${a.access.driveMinutesToCenter} دقيقة للمركز، و${a.access.transitCount} محطة نقل عام.

**التوصية المبدئية:** ${
    a.score.total >= 60
      ? "الموقع واعد؛ ركّز على التميز في الجودة والخدمة مقابل المنافسين الضعفاء."
      : a.score.total >= 45
      ? "الموقع متوسط؛ يحتاج تموضعًا واضحًا ودراسة إيجارات قبل الالتزام."
      : "الموقع ضعيف حسب المؤشرات الحالية؛ قارن مع أحياء بديلة."
  }${NOTE}`;
}

export function fallbackFeasibility(a: Analysis): Feasibility {
  const b = businessById(a.businessType).name;
  const verdict = a.score.total >= 62 ? "go" : a.score.total >= 45 ? "caution" : "no_go";
  return {
    verdict,
    headline: `${b} في ${a.label}: ${verdict === "go" ? "فرصة واعدة" : verdict === "caution" ? "فرصة مشروطة" : "غير موصى به حاليًا"}`,
    summary: `حصل الموقع على ${a.score.total}/100. يوجد ${a.stats.competitorCount} منافس بمتوسط تقييم ${a.stats.avgRating ?? "—"}★، و${a.stats.weakCount} منهم دون 4.0★.`,
    targetSegment: "سكان الحي والعاملون في المنشآت القريبة (تقدير عام — يحتاج تحقق ميداني)",
    positioning: a.stats.weakCount > a.stats.strongCount ? "التميز بالجودة وتجربة العميل" : "التخصص في شريحة أو منتج غير مخدوم",
    differentiators: ["جودة ثابتة وخدمة سريعة", "حضور قوي في تطبيقات التوصيل", "تجربة رقمية وبرنامج ولاء"],
    risks: [
      { risk: "وجود منافسين أقوياء راسخين", mitigation: "تموضع مختلف وعدم المنافسة على السعر فقط" },
      { risk: "ارتفاع الإيجارات (غير متوفرة في البيانات)", mitigation: "جمع عروض إيجار فعلية قبل الالتزام" },
    ],
    estimates: [{ item: "الإيجار والتأسيس", range: "غير متاح", note: "أضف مفتاح Gemini لتقديرات أدق، وتحقق من السوق الفعلي" }],
    nextSteps: ["زيارة ميدانية في أوقات الذروة", "جمع 3 عروض إيجار", "مقارنة مع حيين بديلين"],
  };
}

export function fallbackExecutive(a: Analysis): ExecutiveSummary {
  return {
    headline: `تقييم ${a.label}: ${a.score.total}/100 (${a.score.grade})`,
    paragraphs: [
      `يقيّم هذا التقرير ملاءمة ${a.label} لنشاط ${businessById(a.businessType).name} ضمن نطاق ${a.radiusKm} كم.`,
      `رُصد ${a.stats.competitorCount} منافس بمتوسط تقييم ${a.stats.avgRating ?? "—"}★ وإجمالي ${a.stats.totalReviews.toLocaleString("en-US")} مراجعة.`,
    ],
    keyFindings: a.score.components.map((c) => `${c.label}: ${c.score}/${c.max} — ${c.detail}`),
    recommendation: fallbackFeasibility(a).headline,
  };
}
