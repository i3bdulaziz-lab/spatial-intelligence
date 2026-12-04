import "server-only";
import { GoogleGenAI } from "@google/genai";

export const geminiKey = () => process.env.GEMINI_API_KEY?.trim() || "";
export const geminiModel = () => process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";

let client: GoogleGenAI | null = null;
function ai() {
  if (!client) client = new GoogleGenAI({ apiKey: geminiKey() });
  return client;
}

export interface Turn {
  role: "user" | "model";
  text: string;
}

export async function* streamText(system: string, turns: Turn[]): AsyncGenerator<string> {
  const stream = await ai().models.generateContentStream({
    model: geminiModel(),
    contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
    config: { systemInstruction: system, temperature: 0.4 },
  });
  for await (const chunk of stream) {
    if (chunk.text) yield chunk.text;
  }
}

export async function generateJson<T>(system: string, prompt: string): Promise<T> {
  const res = await ai().models.generateContent({
    model: geminiModel(),
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { systemInstruction: system, temperature: 0.3, responseMimeType: "application/json" },
  });
  const text = (res.text ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "");
  return JSON.parse(text) as T;
}
