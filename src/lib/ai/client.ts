import { GoogleGenAI } from "@google/genai";

export class AiConfigError extends Error {
  constructor(
    message = "GEMINI_API_KEY не настроен на сервере. Добавьте ключ в файл .env."
  ) {
    super(message);
    this.name = "AiConfigError";
  }
}

export class AiProviderError extends Error {
  constructor(message = "Ошибка обращения к Gemini API") {
    super(message);
    this.name = "AiProviderError";
  }
}

export function isAiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

function getAiClient(): GoogleGenAI {
  if (!isAiConfigured()) {
    throw new AiConfigError();
  }
  return new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!.trim() });
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }
  return trimmed;
}

export interface GenerateOptions {
  systemInstruction: string;
  prompt: string;
  temperature?: number;
}

export async function generateText({
  systemInstruction,
  prompt,
  temperature = 0.7,
}: GenerateOptions): Promise<string> {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      throw new AiProviderError("Модель вернула пустой ответ");
    }
    return text;
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiProviderError) {
      throw error;
    }
    const msg =
      error instanceof Error ? error.message : "Неизвестная ошибка Gemini API";
    throw new AiProviderError(`Gemini API: ${msg}`);
  }
}

export async function generateStructuredJson<T>({
  systemInstruction,
  prompt,
  temperature = 0.5,
}: GenerateOptions): Promise<T> {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
        responseMimeType: "application/json",
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new AiProviderError("Модель вернула пустой JSON-ответ");
    }

    const cleaned = stripJsonFences(rawText);
    return JSON.parse(cleaned) as T;
  } catch (error) {
    if (error instanceof AiConfigError || error instanceof AiProviderError) {
      throw error;
    }
    const msg =
      error instanceof Error ? error.message : "Ошибка обработки JSON-ответа AI";
    throw new AiProviderError(`Gemini JSON: ${msg}`);
  }
}
