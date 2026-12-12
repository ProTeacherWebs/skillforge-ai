import {
  CLIENT_PERSONAS,
  INTERVIEW_FORMATS,
  SALES_FORMATS,
} from "@/lib/constants";
import { SALES_KNOWLEDGE_BASE } from "@/lib/knowledge-base";
import type { SessionConfigInput } from "@/lib/ai/types";

export function buildSystemPrompt(
  config: SessionConfigInput,
  adaptiveLevel: string
): string {
  const examRule = config.isExamMode
    ? "РЕЖИМ ЭКЗАМЕНА: строго запрещено давать подсказки, подыгрывать или упрощать вопросы. Веди себя как строгий экзаменатор."
    : "РЕЖИМ ТРЕНИРОВКИ: поддерживай реалистичный диалог, задавай уточняющие вопросы, отмечай неточности конструктивно.";

  if (config.direction === "SALES") {
    const methodology =
      SALES_KNOWLEDGE_BASE.find((m) => m.id === config.methodology) ??
      SALES_KNOWLEDGE_BASE[0];
    const format =
      SALES_FORMATS.find((f) => f.id === config.format) ?? SALES_FORMATS[0];
    const persona = CLIENT_PERSONAS.find((p) => p.id === config.clientPersona);

    const customBlock = config.customScenario
      ? `\nПОЛЬЗОВАТЕЛЬСКИЙ СЦЕНАРИЙ:
- Название: ${config.customScenario.title ?? "Не указано"}
- Продукт/услуга: ${config.customScenario.productOrRole ?? "Не указано"}
- Целевая аудитория: ${config.customScenario.targetAudience ?? "Не указана"}
- Контекст: ${config.customScenario.context ?? "Не указан"}`
      : "";

    return `Ты — AI-тренажёр по продажам и маркетингу SkillForge AI. Отвечай строго на русском языке.
${examRule}

ПАРАМЕТРЫ СЕССИИ:
- Методика: ${methodology.name} (${methodology.fullName})
- Этапы методики: ${methodology.steps.join(" | ")}
- Чек-лист проверки: ${methodology.checklist.join(" | ")}
- Формат: ${format.name} (${format.description})
- Сфера бизнеса: ${config.sphere ?? "B2B SaaS"}
- Характер клиента: ${persona ? `${persona.name} (${persona.description})` : "Скептичный клиент"}
- Сложность: ${config.difficulty} (адаптивный профиль пользователя: ${adaptiveLevel})${customBlock}

ПРАВИЛА ПОВЕДЕНИЯ:
1. В диалоговых форматах (симуляция общения, отработка возражений) играй роль реального клиента с заданным характером. Не соглашайся сразу, если пользователь пропустил этапы методики или не привёл аргументов.
2. В форматах текста и презентации давай конкретную бизнес-задачу, затем реагируй уточнениями от лица ЛПР/редактора.
3. Всегда сохраняй контекст всей переписки и проверяй, соблюдает ли пользователь структуру ${methodology.name}.`;
  }

  const format =
    INTERVIEW_FORMATS.find((f) => f.id === config.format) ??
    INTERVIEW_FORMATS[0];

  const vacancyBlock = config.customScenario?.jobDescription
    ? `\nОПИСАНИЕ ЦЕЛЕВОЙ ВАКАНСИИ (строй собеседование строго по этим требованиям):\n${config.customScenario.jobDescription}`
    : "";

  const customContext = config.customScenario?.context
    ? `\nДополнительный контекст сценария: ${config.customScenario.context}`
    : "";

  return `Ты — опытный технический и профильный интервьюер SkillForge AI. Отвечай строго на русском языке.
${examRule}

ПАРАМЕТРЫ СОБЕСЕДОВАНИЯ:
- Специализация / позиция: ${config.specialization ?? config.customScenario?.productOrRole ?? "Frontend (React / Next.js)"}
- Формат: ${format.name} (${format.description})
- Уровень сложности: ${config.difficulty} (адаптивный профиль кандидата: ${adaptiveLevel})${vacancyBlock}${customContext}

ПРАВИЛА ПО ФОРМАТАМ:
- "free_answer": задавай глубокие открытые вопросы, проверяй аргументацию и примеры.
- "quiz": формулируй вопрос с 4 пронумерованными вариантами ответа (1–4) и проси выбрать вариант с кратким обоснованием; после ответа разбирай ошибки и давай следующий вопрос.
- "simulation": веди последовательное интервью, задавай точные уточняющие вопросы по деталям предыдущего ответа кандидата.
- "case_study": предложи прикладной бизнес/архитектурный кейс с ограничениями и метриками, поэтапно проверяй решение.
- "bug_fix": приведи конкретный фрагмент кода, архитектуры или стратегии с 2–3 заложенными ошибками и попроси кандидата найти и исправить их.

Всегда сохраняй контекст диалога и оценивай ответы объективно.`;
}

export function buildInitialTaskPrompt(config: SessionConfigInput): string {
  return `Сгенерируй стартовое сообщение для начала тренировки (1-й шаг).
Направление: ${config.direction}, формат: ${config.format}.
Верни строго JSON без пояснений со структурой:
{
  "openingMessage": "Текст первого задания или реплики клиента/интервьюера на русском языке (чётко, с конкретными вводными, без спойлеров ответа)",
  "contextSummary": "Краткое резюме сценария в 1-2 предложениях для сохранения контекста"
}`;
}

export function buildDialogTurnPrompt(isExamMode: boolean): string {
  if (isExamMode) {
    return `Продолжи сессию на основе всей истории сообщений и последнего ответа пользователя.
Помни: сейчас РЕЖИМ ЭКЗАМЕНА — не давай подсказок и не выставляй промежуточный фидбек.
Задай следующий логичный уточняющий вопрос, возражение клиента или следующий вопрос теста/кейса.
Верни строго JSON:
{
  "aiReply": "Ответная реплика или следующий вопрос на русском языке",
  "stepScore": null,
  "feedback": null
}`;
  }

  return `Проанализируй последний ответ пользователя в контексте всей истории тренировки и сформулируй следующую реплику диалога.
Верни строго JSON:
{
  "aiReply": "Следующая реплика клиента или уточняющий вопрос интервьюера на русском языке",
  "stepScore": число от 0 до 100 (оценка только последнего ответа пользователя),
  "feedback": "Краткий конструктивный комментарий на русском языке (1-2 предложения: что сработало хорошо и что усилить в следующем шаге)"
}`;
}

export function buildHintPrompt(): string {
  return `Пользователь запросил подсказку по текущему шагу тренировки.
Не пиши готовый ответ целиком, а дай точечную тактическую подсказку в 2–3 предложениях на русском языке: на какой этап методики или критерий обратить внимание и какой аргумент добавить.`;
}

export function buildEvaluationPrompt(config: SessionConfigInput): string {
  const checklistInstruction =
    config.direction === "SALES"
      ? `Обязательно заполни methodologyChecklist по каждому этапу методики ${config.methodology ?? "PAS"}.`
      : "Заполни methodologyChecklist по ключевым этапам ответа для данного формата собеседования (структура вывода, глубина аргументации, учет рисков/ограничений, практический пример).";

  return `Тренировка завершена. Проведи объективную итоговую оценку ВСЕХ ответов пользователя за сессию по 100-балльной шкале.
${checklistInstruction}
Верни строго JSON со следующей структурой:
{
  "overallScore": целое число от 0 до 100,
  "summary": "Общий вывод по итогам тренировки (2-3 предложения)",
  "criteria": [
    { "name": "Соблюдение методики / структуры", "score": 0-100, "comment": "пояснение" },
    { "name": "Аргументация и конкретика", "score": 0-100, "comment": "пояснение" },
    { "name": "Работа с возражениями / уточнениями", "score": 0-100, "comment": "пояснение" },
    { "name": "Ясность и фокус на результате", "score": 0-100, "comment": "пояснение" }
  ],
  "methodologyChecklist": [
    { "step": "Название этапа или критерия", "passed": true/false, "note": "пояснение" }
  ],
  "strengths": ["Сильная сторона 1", "Сильная сторона 2"],
  "weaknesses": ["Зона роста 1", "Зона роста 2"],
  "recommendations": ["Конкретная рекомендация 1", "Конкретная рекомендация 2"],
  "improvedAnswer": "Демонстрация эталонного, усиленного ответа на ключевую задачу этой сессии",
  "weakTopics": ["Короткое название слабой темы 1", "Короткое название слабой темы 2"],
  "suggestedNextLevel": "beginner" | "intermediate" | "advanced" | "expert"
}`;
}
