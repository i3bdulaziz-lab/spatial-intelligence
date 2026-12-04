import { NextResponse } from "next/server";
import { ANALYST_SYSTEM, analysisContext } from "@/lib/context";
import { fallbackExecutive, fallbackFeasibility } from "@/lib/fallback";
import { generateJson, geminiKey } from "@/lib/gemini";
import type { Analysis, ExecutiveSummary, Feasibility } from "@/lib/types";

interface Body {
  kind: "feasibility" | "executive";
  analysis: Analysis;
}

const FEASIBILITY_PROMPT = `أعد دراسة جدوى مبدئية لهذا الموقع بصيغة JSON فقط بالمفاتيح التالية:
{
  "verdict": "go" | "caution" | "no_go",
  "headline": "جملة واحدة تلخص الحكم",
  "summary": "فقرة من 2-3 جمل تستند للأرقام الموثقة",
  "targetSegment": "الشريحة المستهدفة الأنسب",
  "positioning": "التموضع المقترح مقابل المنافسين",
  "differentiators": ["3-5 أفكار تميز عملية مرتبطة بفجوات المنافسين"],
  "risks": [{"risk": "...", "mitigation": "..."}],
  "estimates": [{"item": "مثل: الإيجار السنوي / تكلفة التأسيس / نقطة التعادل", "range": "نطاق بالريال", "note": "تقدير — اذكر الافتراض"}],
  "nextSteps": ["3-5 خطوات تحقق قبل الاستثمار"]
}
كل التقديرات المالية غير موجودة في البيانات، فاجعلها نطاقات تقديرية واقعية للسوق السعودي ووضّح أنها تقديرية.`;

const EXEC_PROMPT = `اكتب ملخصًا تنفيذيًا لصاحب القرار بصيغة JSON فقط:
{
  "headline": "عنوان الحكم في جملة",
  "paragraphs": ["2-3 فقرات قصيرة تستند للأرقام"],
  "keyFindings": ["4-6 نتائج رئيسية مختصرة بالأرقام"],
  "recommendation": "التوصية النهائية في جملتين"
}`;

export async function POST(req: Request) {
  const { kind, analysis } = (await req.json()) as Body;
  if (!analysis) return NextResponse.json({ error: "لا يوجد تحليل" }, { status: 400 });

  if (!geminiKey()) {
    return NextResponse.json({
      source: "rules",
      data: kind === "feasibility" ? fallbackFeasibility(analysis) : fallbackExecutive(analysis),
    });
  }
  try {
    const prompt = `${analysisContext(analysis)}\n\n${kind === "feasibility" ? FEASIBILITY_PROMPT : EXEC_PROMPT}`;
    const data =
      kind === "feasibility"
        ? await generateJson<Feasibility>(ANALYST_SYSTEM, prompt)
        : await generateJson<ExecutiveSummary>(ANALYST_SYSTEM, prompt);
    return NextResponse.json({ source: "gemini", data });
  } catch (e) {
    console.error(e);
    return NextResponse.json({
      source: "rules",
      warning: `تعذر توليد التحليل عبر Gemini: ${(e as Error).message.slice(0, 160)}`,
      data: kind === "feasibility" ? fallbackFeasibility(analysis) : fallbackExecutive(analysis),
    });
  }
}
