import { NextResponse } from "next/server";
import { runAnalysis } from "@/lib/analyze";
import { CITIES } from "@/lib/config";
import type { AnalyzeRequest } from "@/lib/types";

export async function POST(req: Request) {
  let body: AnalyzeRequest;
  try {
    body = (await req.json()) as AnalyzeRequest;
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }
  if (!CITIES.some((c) => c.id === body.city)) {
    return NextResponse.json({ error: "مدينة غير مدعومة" }, { status: 400 });
  }
  try {
    const analysis = await runAnalysis(body);
    return NextResponse.json(analysis);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "تعذر إكمال التحليل: " + (e as Error).message }, { status: 500 });
  }
}
