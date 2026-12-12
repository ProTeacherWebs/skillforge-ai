import { GoogleGenAI } from "@google/genai";

export type AiProviderName = "groq" | "gemini";

export class AiConfigError extends Error {
  constructor(
    message = "Не настроен API-ключ AI на сервере. Добавьте GROQ_API_KEY или GEMINI_API_KEY в файл .env."
  ) {
    super(message);
    this.name = "AiConfigError";
  }
}

export class AiProviderError extends Error {
  constructor(message = "Ошибка обращения к AI-провайдеру") {
    super(message);
    this.name = "AiProviderError";
  }
}

export function isGroqConfigured(): boolean {
  const key = process.env.GROQ_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

export function getGroqModel(): string {
  return process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
}

export function getActiveAiProvider(): AiProviderName | null {
  const preferred = process.env.AI_PROVIDER?.trim().toLowerCase();

  if (preferred === "groq") {
    return isGroqConfigured() ? "groq" : null;
  }
  if (preferred === "gemini") {
    return isGeminiConfigured() ? "gemini" : null;
  }

  // "auto" или не указано: используем доступный ключ (приоритет у Groq, если задан, либо Gemini)
  if (isGroqConfigured()) return "groq";
  if (isGeminiConfigured()) return "gemini";
  return null;
}

export function isAiConfigured(): boolean {
  return getActiveAiProvider() !== null;
}

function getGeminiClient(): GoogleGenAI {
  if (!isGeminiConfigured()) {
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

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

async function callGroq(
  options: GenerateOptions,
  jsonMode: boolean
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new AiConfigError();
  }

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getGroqModel(),
      messages: [
        { role: "system", content: options.systemInstruction },
        { role: "user", content: options.prompt },
      ],
      temperature: options.temperature ?? 0.7,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  const data = (await res.json().catch(() => ({}))) as GroqChatResponse;
  if (!res.ok) {
    const errMsg =
      data.error?.message || `HTTP ${res.status} от Groq API`;
    throw new AiProviderError(`Groq API: ${errMsg}`);
  }

  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new AiProviderError("Groq API вернул пустой ответ");
  }
  return text;
}

export async function generateText({
  systemInstruction,
  prompt,
  temperature = 0.7,
}: GenerateOptions): Promise<string> {
  const provider = getActiveAiProvider();
  if (!provider) {
    throw new AiConfigError();
  }

  if (provider === "groq") {
    return callGroq({ systemInstruction, prompt, temperature }, false);
  }

  const ai = getGeminiClient();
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
  const provider = getActiveAiProvider();
  if (!provider) {
    throw new AiConfigError();
  }

  if (provider === "groq") {
    try {
      const rawText = await callGroq(
        { systemInstruction, prompt, temperature },
        true
      );
      return JSON.parse(stripJsonFences(rawText)) as T;
    } catch (error) {
      if (error instanceof AiConfigError || error instanceof AiProviderError) {
        throw error;
      }
      const msg =
        error instanceof Error
          ? error.message
          : "Ошибка обработки JSON-ответа Groq";
      throw new AiProviderError(`Groq JSON: ${msg}`);
    }
  }

  const ai = getGeminiClient();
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

export async function transcribeAudioBuffer(
  audioBuffer: Buffer,
  mimeType = "audio/ogg"
): Promise<string> {
  if (isGroqConfigured()) {
    const apiKey = process.env.GROQ_API_KEY!.trim();
    const form = new FormData();
    const bytes = new Uint8Array(audioBuffer);
    const blob = new Blob([bytes], { type: mimeType });
    form.append("file", blob, "voice.ogg");
    form.append("model", "whisper-large-v3-turbo");
    form.append("language", "ru");

    const res = await fetch(
      "https://api.groq.com/openai/v1/audio/transcriptions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      text?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.text?.trim()) {
      throw new AiProviderError(
        data.error?.message || "Не удалось распознать голосовое сообщение (Groq)"
      );
    }

    return data.text.trim();
  }

  if (isGeminiConfigured()) {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: [
        {
          role: "user",
          parts: [
            {
              text: "Точно расшифруй это голосовое сообщение в текст на русском языке. Верни только расшифрованный текст без пояснений.",
            },
            {
              inlineData: {
                mimeType,
                data: audioBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
    });

    const text = response.text?.trim();
    if (!text) {
      throw new AiProviderError(
        "Не удалось распознать голосовое сообщение (Gemini)"
      );
    }
    return text;
  }

  throw new AiConfigError();
}
