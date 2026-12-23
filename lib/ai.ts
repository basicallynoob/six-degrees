import { GoogleGenAI } from "@google/genai";
import { generateText, Output } from "ai";
import { z } from "zod";

const GATEWAY_MODEL = "google/gemini-3.5-flash";
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export type AiProvider = "gemini" | "gateway";

export function activeAiProvider(): AiProvider {
  return process.env.GEMINI_API_KEY ? "gemini" : "gateway";
}

let gemini: GoogleGenAI | null = null;

function geminiClient(apiKey: string) {
  gemini ??= new GoogleGenAI({ apiKey });
  return gemini;
}

/**
 * Uses Gemini directly through @google/genai when GEMINI_API_KEY is set.
 * Without a key it falls back to Gemini through Vercel AI Gateway, which is
 * authenticated automatically on Vercel, so the game still runs before setup.
 */
export async function generateStructured<T>({
  schema,
  system,
  prompt,
  temperature,
}: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  temperature: number;
}): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const jsonSchema: Record<string, unknown> = { ...z.toJSONSchema(schema) };
    delete jsonSchema.$schema;
    const response = await geminiClient(apiKey).models.generateContent({
      model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: system,
        temperature,
        responseMimeType: "application/json",
        responseJsonSchema: jsonSchema,
      },
    });
    const text = response.text;
    if (!text) throw new Error("Gemini returned an empty response");
    return schema.parse(JSON.parse(text));
  }

  const { output } = await generateText({
    model: GATEWAY_MODEL,
    system,
    prompt,
    temperature,
    output: Output.object({ schema }),
  });
  return output;
}
