import { generateStructuredJson, generateText } from "@/lib/ai/client";
import {
  buildDialogTurnPrompt,
  buildEvaluationPrompt,
  buildHintPrompt,
  buildInitialTaskPrompt,
  buildSystemPrompt,
} from "@/lib/ai/prompts";
import type {
  DialogTurnResult,
  EvaluationResult,
  InitialTaskResult,
  SessionConfigInput,
} from "@/lib/ai/types";

export interface HistoryMessageLike {
  role: string;
  content: string;
}

function formatTranscript(messages: HistoryMessageLike[]): string {
  if (messages.length === 0) return "(Сообщений пока нет)";
  return messages
    .map((m) => {
      const label =
        m.role === "USER" ? "ПОЛЬЗОВАТЕЛЬ" : m.role === "AI" ? "AI" : "СИСТЕМА";
      return `[${label}]: ${m.content}`;
    })
    .join("\n\n");
}

function clampScore(value: unknown, fallback = 70): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export async function generateInitialTask(
  config: SessionConfigInput,
  adaptiveLevel: string
): Promise<InitialTaskResult> {
  const systemInstruction = buildSystemPrompt(config, adaptiveLevel);
  const prompt = buildInitialTaskPrompt(config);

  const result = await generateStructuredJson<InitialTaskResult>({
    systemInstruction,
    prompt,
    temperature: 0.7,
  });

  return {
    openingMessage:
      result.openingMessage?.trim() ||
      "Расскажите, как вы подойдёте к решению этой задачи с учётом заданных условий.",
    contextSummary:
      result.contextSummary?.trim() ||
      `Тренировка (${config.direction}, формат: ${config.format})`,
  };
}

export async function generateNextTurn(
  config: SessionConfigInput,
  adaptiveLevel: string,
  history: HistoryMessageLike[]
): Promise<DialogTurnResult> {
  const systemInstruction = buildSystemPrompt(config, adaptiveLevel);
  const transcript = formatTranscript(history);
  const prompt = `ИСТОРИЯ ТЕКУЩЕЙ СЕССИИ:\n${transcript}\n\n${buildDialogTurnPrompt(
    Boolean(config.isExamMode)
  )}`;

  const result = await generateStructuredJson<DialogTurnResult>({
    systemInstruction,
    prompt,
    temperature: 0.65,
  });

  return {
    aiReply:
      result.aiReply?.trim() ||
      "Уточните, пожалуйста, какие конкретные аргументы и цифры вы приведёте на следующем шаге?",
    stepScore: config.isExamMode
      ? null
      : result.stepScore !== null && result.stepScore !== undefined
        ? clampScore(result.stepScore)
        : null,
    feedback: config.isExamMode ? null : (result.feedback?.trim() ?? null),
  };
}

export async function generateSessionHint(
  config: SessionConfigInput,
  adaptiveLevel: string,
  history: HistoryMessageLike[]
): Promise<string> {
  const systemInstruction = buildSystemPrompt(config, adaptiveLevel);
  const transcript = formatTranscript(history);
  const prompt = `ИСТОРИЯ СЕССИИ:\n${transcript}\n\n${buildHintPrompt()}`;

  return generateText({
    systemInstruction,
    prompt,
    temperature: 0.5,
  });
}

export async function evaluateTrainingSession(
  config: SessionConfigInput,
  adaptiveLevel: string,
  history: HistoryMessageLike[]
): Promise<EvaluationResult> {
  const systemInstruction = buildSystemPrompt(config, adaptiveLevel);
  const transcript = formatTranscript(history);
  const prompt = `ПОЛНАЯ ИСТОРИЯ ТРЕНИРОВКИ:\n${transcript}\n\n${buildEvaluationPrompt(
    config
  )}`;

  const raw = await generateStructuredJson<Partial<EvaluationResult>>({
    systemInstruction,
    prompt,
    temperature: 0.35,
  });

  const overallScore = clampScore(raw.overallScore, 68);
  const criteria = Array.isArray(raw.criteria)
    ? raw.criteria.map((c) => ({
        name: String(c.name || "Критерий"),
        score: clampScore(c.score, overallScore),
        comment: String(c.comment || ""),
      }))
    : [];

  const methodologyChecklist = Array.isArray(raw.methodologyChecklist)
    ? raw.methodologyChecklist.map((item) => ({
        step: String(item.step || "Этап"),
        passed: Boolean(item.passed),
        note: String(item.note || ""),
      }))
    : [];

  const validLevels = ["beginner", "intermediate", "advanced", "expert"] as const;
  const suggestedNextLevel = validLevels.includes(
    raw.suggestedNextLevel as (typeof validLevels)[number]
  )
    ? (raw.suggestedNextLevel as (typeof validLevels)[number])
    : computeAdaptiveLevel(adaptiveLevel, [overallScore]);

  return {
    overallScore,
    summary:
      raw.summary?.trim() ||
      "Сессия завершена. Ниже представлены детализация оценки и рекомендации по улучшению.",
    criteria,
    methodologyChecklist,
    strengths: Array.isArray(raw.strengths) ? raw.strengths.map(String) : [],
    weaknesses: Array.isArray(raw.weaknesses) ? raw.weaknesses.map(String) : [],
    recommendations: Array.isArray(raw.recommendations)
      ? raw.recommendations.map(String)
      : [],
    improvedAnswer:
      raw.improvedAnswer?.trim() ||
      "Сформулируйте ответ с опорой на конкретную боль, измеримую выгоду и чёткий следующий шаг.",
    weakTopics: Array.isArray(raw.weakTopics) ? raw.weakTopics.map(String) : [],
    suggestedNextLevel,
  };
}

const ORDERED_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
] as const;

export function computeAdaptiveLevel(
  currentLevel: string,
  recentScores: number[]
): "beginner" | "intermediate" | "advanced" | "expert" {
  const normalized = currentLevel.toLowerCase();
  const mappedCurrent =
    normalized === "junior"
      ? "beginner"
      : normalized === "middle"
        ? "intermediate"
        : normalized === "senior"
          ? "advanced"
          : normalized === "lead"
            ? "expert"
            : ORDERED_LEVELS.includes(
                  normalized as (typeof ORDERED_LEVELS)[number]
                )
              ? (normalized as (typeof ORDERED_LEVELS)[number])
              : "intermediate";

  if (recentScores.length === 0) return mappedCurrent;

  const avg =
    recentScores.reduce((acc, s) => acc + s, 0) / recentScores.length;
  const idx = ORDERED_LEVELS.indexOf(mappedCurrent);

  if (avg >= 85 && idx < ORDERED_LEVELS.length - 1) {
    return ORDERED_LEVELS[idx + 1];
  }
  if (avg < 55 && idx > 0) {
    return ORDERED_LEVELS[idx - 1];
  }
  return mappedCurrent;
}
