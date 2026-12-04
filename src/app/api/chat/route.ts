import { ANALYST_SYSTEM, analysisContext } from "@/lib/context";
import { fallbackChat } from "@/lib/fallback";
import { geminiKey, streamText, type Turn } from "@/lib/gemini";
import type { Analysis, ChatMessage } from "@/lib/types";

interface Body {
  messages: ChatMessage[];
  analysis: Analysis | null;
  comparison: Analysis[];
}

export async function POST(req: Request) {
  const { messages, analysis, comparison } = (await req.json()) as Body;
  const last = messages.at(-1)?.content ?? "";
  const encoder = new TextEncoder();

  if (!geminiKey()) {
    return new Response(fallbackChat(analysis, last), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  let context = analysis ? `# الموقع النشط\n${analysisContext(analysis)}` : "لا يوجد موقع نشط بعد.";
  const others = (comparison ?? []).filter((c) => c.id !== analysis?.id);
  if (others.length) {
    context +=
      "\n\n# مواقع أخرى في قائمة المقارنة\n" + others.map((c) => analysisContext(c, 8)).join("\n\n---\n\n");
  }

  const turns: Turn[] = [
    { role: "user", text: `البيانات الموثقة المتاحة لك:\n\n${context}` },
    { role: "model", text: "تم استلام البيانات. ما سؤالك؟" },
    ...messages.slice(-12).map((m): Turn => ({ role: m.role === "assistant" ? "model" : "user", text: m.content })),
  ];

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of streamText(ANALYST_SYSTEM, turns)) controller.enqueue(encoder.encode(chunk));
      } catch (e) {
        console.error(e);
        controller.enqueue(encoder.encode(`\n\n⚠️ تعذر الاتصال بـ Gemini: ${(e as Error).message.slice(0, 200)}`));
      }
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
}
