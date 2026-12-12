import { Bot, InlineKeyboard, type Context } from "grammy";
import type { Prisma } from "@/generated/prisma/client";
import {
  INTERVIEW_DIRECTIONS,
  SALES_METHODOLOGIES,
} from "@/lib/constants";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { transcribeAudioBuffer } from "@/lib/ai/client";
import {
  computeAdaptiveLevel,
  evaluateTrainingSession,
  generateInitialTask,
  generateNextTurn,
  generateSessionHint,
} from "@/lib/ai/engine";
import { dbSessionToConfig } from "@/lib/ai/session-helpers";
import type { SessionConfigInput } from "@/lib/ai/types";

const INTERVIEW_SKILLS = INTERVIEW_DIRECTIONS.flatMap((dir) =>
  dir.specializations.slice(0, 2).map((spec) => ({
    label: spec,
    direction: dir.name,
  }))
);

export function isTelegramConfigured(): boolean {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  return Boolean(token && token.length > 15);
}

function truncateForTelegram(text: string, limit = 3800): string {
  if (text.length <= limit) return text;
  return `${text.slice(0, limit - 20)}\n\n...(сообщение сокращено)`;
}

function buildMainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("💼 Тренажёр продаж", "menu:sales")
    .row()
    .text("🎯 Подготовка к собеседованию", "menu:interview")
    .row()
    .text("✍️ Своя тема тренировки", "menu:custom");
}

function buildSalesKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  SALES_METHODOLOGIES.forEach((m, idx) => {
    kb.text(m.name, `sales_m:${m.id}`);
    if ((idx + 1) % 3 === 0) kb.row();
  });
  kb.row().text("⬅️ Главное меню", "menu:root");
  return kb;
}

function buildInterviewKeyboard(): InlineKeyboard {
  const kb = new InlineKeyboard();
  INTERVIEW_SKILLS.forEach((item, idx) => {
    kb.text(item.label, `int_s:${idx}`).row();
  });
  kb.text("⬅️ Главное меню", "menu:root");
  return kb;
}

function buildSessionKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text("💡 Подсказка", "sess:hint")
    .text("⏭ Следующий вопрос", "sess:next")
    .row()
    .text("🎯 Выбрать навык", "sess:skill")
    .text("🏁 Завершить с итогами", "sess:finish");
}

async function getOrCreateTelegramContext(ctx: Context) {
  const prisma = getPrisma();
  const chatId = String(ctx.chat?.id ?? ctx.from?.id ?? "");
  const telegramId = String(ctx.from?.id ?? chatId);
  const firstName = ctx.from?.first_name || "Пользователь";

  let user = await prisma.user.findUnique({ where: { telegramId } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        name: `${firstName} (TG)`,
        telegramId,
        isGuest: false,
        currentLevel: "middle",
      },
    });
  }

  let state = await prisma.telegramState.findUnique({ where: { chatId } });
  if (!state) {
    state = await prisma.telegramState.create({
      data: {
        chatId,
        userId: user.id,
        currentStep: "MENU",
      },
    });
  } else if (!state.userId) {
    state = await prisma.telegramState.update({
      where: { chatId },
      data: { userId: user.id },
    });
  }

  return { prisma, chatId, user, state };
}

async function startBotSession(
  ctx: Context,
  config: SessionConfigInput,
  headerLabel: string
) {
  const { prisma, chatId, user } = await getOrCreateTelegramContext(ctx);
  const initial = await generateInitialTask(config, user.currentLevel);

  const created = await prisma.trainingSession.create({
    data: {
      userId: user.id,
      direction: config.direction,
      format: config.format,
      methodology: config.methodology ?? null,
      sphere: config.sphere ?? null,
      specialization: config.specialization ?? null,
      difficulty: config.difficulty,
      clientPersona: config.clientPersona ?? null,
      isExamMode: false,
      contextSummary:
        config.customScenario?.jobDescription ||
        config.customScenario?.context ||
        initial.contextSummary,
      messages: {
        create: {
          role: "AI",
          content: initial.openingMessage,
          inputType: "TEXT",
        },
      },
    },
  });

  await prisma.telegramState.update({
    where: { chatId },
    data: {
      currentStep: "IN_SESSION",
      selectedDirection: config.direction,
      selectedSkill: config.methodology ?? config.specialization ?? null,
      activeSessionId: created.id,
    },
  });

  await ctx.reply(
    truncateForTelegram(
      `${headerLabel}\n\n${initial.openingMessage}\n\nОтправьте ваш ответ текстом или голосовым сообщением:`
    ),
    { reply_markup: buildSessionKeyboard() }
  );
}

async function processUserTurn(
  ctx: Context,
  userContent: string,
  inputType: "TEXT" | "VOICE"
) {
  const { prisma, chatId, user, state } = await getOrCreateTelegramContext(ctx);

  if (!state.activeSessionId) {
    await ctx.reply("Выберите направление или навык с помощью кнопок ниже:", {
      reply_markup: buildMainMenuKeyboard(),
    });
    return;
  }

  const session = await prisma.trainingSession.findUnique({
    where: { id: state.activeSessionId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!session || session.status === "COMPLETED") {
    await prisma.telegramState.update({
      where: { chatId },
      data: { activeSessionId: null, currentStep: "MENU" },
    });
    await ctx.reply(
      "Текущая тренировка уже завершена. Выберите новую тему:",
      { reply_markup: buildMainMenuKeyboard() }
    );
    return;
  }

  await prisma.sessionMessage.create({
    data: {
      sessionId: session.id,
      role: "USER",
      content: userContent,
      inputType,
    },
  });

  const history = [
    ...session.messages.map((m) => ({ role: m.role, content: m.content })),
    { role: "USER", content: userContent },
  ];

  const turn = await generateNextTurn(
    dbSessionToConfig(session),
    user.currentLevel,
    history
  );

  await prisma.sessionMessage.create({
    data: {
      sessionId: session.id,
      role: "AI",
      content: turn.aiReply,
      inputType: "TEXT",
      stepScore: turn.stepScore,
      feedback: turn.feedback,
    },
  });

  const feedbackBlock = turn.feedback
    ? `\n\n📊 Оценка шага${
        turn.stepScore !== null ? ` (${turn.stepScore}/100)` : ""
      }: ${turn.feedback}`
    : "";

  await ctx.reply(truncateForTelegram(`${turn.aiReply}${feedbackBlock}`), {
    reply_markup: buildSessionKeyboard(),
  });
}

async function handleResumeGapStart(ctx: Context, shortCode: string) {
  const prisma = getPrisma();
  const tokenRecord = await prisma.resumeGapToken.findUnique({
    where: { shortCode },
  });

  if (!tokenRecord) {
    await ctx.reply(
      "Ссылка из конструктора резюме не найдена или устарела. Выберите направление вручную:",
      { reply_markup: buildMainMenuKeyboard() }
    );
    return;
  }

  const kb = new InlineKeyboard();
  tokenRecord.missingSkills.slice(0, 8).forEach((skill, idx) => {
    kb.text(`🎯 ${skill}`, `gapskill:${shortCode}:${idx}`).row();
  });
  kb.text("🚀 Тренировать все пробелы", `gapskill:${shortCode}:all`).row();
  kb.text("⬅️ Главное меню", "menu:root");

  await ctx.reply(
    truncateForTelegram(
      `📄 Вакансия: ${tokenRecord.jobTitle}\n📈 Совпадение резюме: ${tokenRecord.matchPercentage}%\n\nНедостающие навыки:\n• ${tokenRecord.missingSkills.join("\n• ")}\n\nВыберите конкретный навык для тренировки:`
    ),
    { reply_markup: kb }
  );
}

export function createTelegramBot(token: string): Bot {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    try {
      if (!isDatabaseConfigured()) {
        await ctx.reply("База данных Neon ещё не подключена.");
        return;
      }

      const { prisma, chatId } = await getOrCreateTelegramContext(ctx);
      await prisma.telegramState.update({
        where: { chatId },
        data: { currentStep: "MENU", activeSessionId: null },
      });

      const payload = ctx.match?.trim() ?? "";
      if (payload.startsWith("gap_")) {
        const shortCode = payload.slice(4);
        await handleResumeGapStart(ctx, shortCode);
        return;
      }

      await ctx.reply(
        "Добро пожаловать в SkillForge AI!\n\nУправление полностью работает через кнопки ниже. Выберите направление или задайте свою тему:",
        { reply_markup: buildMainMenuKeyboard() }
      );
    } catch (error) {
      console.error("TG /start error:", error);
      await ctx.reply("Не удалось запустить меню. Попробуйте ещё раз.");
    }
  });

  bot.on("callback_query:data", async (ctx) => {
    const data = ctx.callbackQuery.data;
    await ctx.answerCallbackQuery().catch(() => {});

    try {
      if (!isDatabaseConfigured()) {
        await ctx.reply("База данных Neon ещё не подключена.");
        return;
      }

      const { prisma, chatId, user, state } =
        await getOrCreateTelegramContext(ctx);

      if (data === "menu:root" || data === "sess:skill") {
        await prisma.telegramState.update({
          where: { chatId },
          data: { currentStep: "MENU" },
        });
        await ctx.reply("Выберите направление или навык для тренировки:", {
          reply_markup: buildMainMenuKeyboard(),
        });
        return;
      }

      if (data === "menu:sales") {
        await ctx.reply("Выберите одну из 12 методик продаж и маркетинга:", {
          reply_markup: buildSalesKeyboard(),
        });
        return;
      }

      if (data === "menu:interview") {
        await ctx.reply("Выберите специализацию для собеседования:", {
          reply_markup: buildInterviewKeyboard(),
        });
        return;
      }

      if (data === "menu:custom") {
        await prisma.telegramState.update({
          where: { chatId },
          data: { currentStep: "AWAITING_CUSTOM_TOPIC" },
        });
        await ctx.reply(
          "Напишите одним сообщением вашу тему, продукт или описание вакансии для тренировки:",
          {
            reply_markup: new InlineKeyboard().text("⬅️ Отмена", "menu:root"),
          }
        );
        return;
      }

      if (data.startsWith("sales_m:")) {
        const methodologyId = data.slice("sales_m:".length);
        await ctx.reply("⏳ AI готовит сценарий по методике " + methodologyId + "...");
        await startBotSession(
          ctx,
          {
            direction: "SALES",
            format: "simulation",
            methodology: methodologyId,
            sphere: "B2B SaaS",
            difficulty: user.currentLevel,
            clientPersona: "skeptical",
          },
          `💼 Продажи · Методика ${methodologyId}`
        );
        return;
      }

      if (data.startsWith("int_s:")) {
        const idx = Number(data.slice("int_s:".length));
        const selected = INTERVIEW_SKILLS[idx] ?? INTERVIEW_SKILLS[0];
        await ctx.reply(`⏳ AI готовит собеседование (${selected.label})...`);
        await startBotSession(
          ctx,
          {
            direction: "INTERVIEW",
            format: "simulation",
            specialization: selected.label,
            difficulty: user.currentLevel,
          },
          `🎯 Собеседование · ${selected.label}`
        );
        return;
      }

      if (data.startsWith("gapskill:")) {
        const [, shortCode, selector] = data.split(":");
        const tokenRecord = await prisma.resumeGapToken.findUnique({
          where: { shortCode },
        });
        if (!tokenRecord) {
          await ctx.reply("Токен вакансии не найден.", {
            reply_markup: buildMainMenuKeyboard(),
          });
          return;
        }

        const focusSkills =
          selector === "all"
            ? tokenRecord.missingSkills
            : [tokenRecord.missingSkills[Number(selector)] ?? tokenRecord.missingSkills[0]];

        await ctx.reply(
          `⏳ Готовим тренировку по навыкам: ${focusSkills.join(", ")}...`
        );

        await startBotSession(
          ctx,
          {
            direction: "INTERVIEW",
            format: "simulation",
            specialization: `${tokenRecord.jobTitle} (${focusSkills.join(", ")})`,
            difficulty: user.currentLevel,
            customScenario: {
              title: `Пробелы резюме: ${tokenRecord.jobTitle}`,
              productOrRole: tokenRecord.jobTitle,
              targetAudience: focusSkills.join(", "),
              jobDescription: tokenRecord.jobDescription,
              context: `Совпадение резюме: ${tokenRecord.matchPercentage}%. Пробелы для отработки: ${focusSkills.join(", ")}.`,
            },
          },
          `📄 Вакансия: ${tokenRecord.jobTitle}\n🎯 Навыки: ${focusSkills.join(", ")}`
        );
        return;
      }

      if (data === "sess:hint") {
        if (!state.activeSessionId) {
          await ctx.reply("Нет активной сессии.", {
            reply_markup: buildMainMenuKeyboard(),
          });
          return;
        }
        const session = await prisma.trainingSession.findUnique({
          where: { id: state.activeSessionId },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        });
        if (!session) return;

        const hint = await generateSessionHint(
          dbSessionToConfig(session),
          user.currentLevel,
          session.messages.map((m) => ({ role: m.role, content: m.content }))
        );
        await ctx.reply(truncateForTelegram(`💡 Подсказка AI:\n\n${hint}`), {
          reply_markup: buildSessionKeyboard(),
        });
        return;
      }

      if (data === "sess:next") {
        await processUserTurn(
          ctx,
          "Перейди к следующему вопросу или следующему этапу сценария.",
          "TEXT"
        );
        return;
      }

      if (data === "sess:finish") {
        if (!state.activeSessionId) {
          await ctx.reply("Нет активной сессии.", {
            reply_markup: buildMainMenuKeyboard(),
          });
          return;
        }
        const session = await prisma.trainingSession.findUnique({
          where: { id: state.activeSessionId },
          include: { messages: { orderBy: { createdAt: "asc" } } },
        });
        if (!session) return;

        await ctx.reply("⏳ AI оценивает ваши ответы по 100-балльной шкале...");

        const evaluation = await evaluateTrainingSession(
          dbSessionToConfig(session),
          user.currentLevel,
          session.messages.map((m) => ({ role: m.role, content: m.content }))
        );

        await prisma.trainingSession.update({
          where: { id: session.id },
          data: {
            status: "COMPLETED",
            score: evaluation.overallScore,
            evaluationJson: evaluation as unknown as Prisma.InputJsonValue,
            completedAt: new Date(),
          },
        });

        const recent = await prisma.trainingSession.findMany({
          where: { userId: user.id, status: "COMPLETED", score: { not: null } },
          orderBy: { completedAt: "desc" },
          take: 5,
          select: { score: true },
        });
        const nextLevel = computeAdaptiveLevel(
          user.currentLevel,
          recent
            .map((r) => r.score)
            .filter((s): s is number => typeof s === "number")
        );
        if (nextLevel !== user.currentLevel) {
          await prisma.user.update({
            where: { id: user.id },
            data: { currentLevel: nextLevel },
          });
        }

        await prisma.telegramState.update({
          where: { chatId },
          data: { activeSessionId: null, currentStep: "MENU" },
        });

        const summaryMsg = [
          `🏁 Тренировка завершена!`,
          `📊 Итоговый балл: ${evaluation.overallScore}/100`,
          ``,
          evaluation.summary,
          ``,
          `✅ Сильные стороны:`,
          ...evaluation.strengths.slice(0, 3).map((s) => `• ${s}`),
          ``,
          `⚠️ Зоны роста:`,
          ...evaluation.weaknesses.slice(0, 3).map((w) => `• ${w}`),
          ``,
          `✨ Эталонный вариант ответа:`,
          evaluation.improvedAnswer,
        ].join("\n");

        await ctx.reply(truncateForTelegram(summaryMsg), {
          reply_markup: new InlineKeyboard().text(
            "🏠 Новая тренировка",
            "menu:root"
          ),
        });
      }
    } catch (error) {
      console.error("TG callback error:", error);
      const msg =
        error instanceof Error ? error.message : "Ошибка обработки команды";
      await ctx.reply(`⚠️ ${msg}`, {
        reply_markup: buildMainMenuKeyboard(),
      });
    }
  });

  bot.on("message:text", async (ctx) => {
    try {
      if (!isDatabaseConfigured()) {
        await ctx.reply("База данных Neon ещё не подключена.");
        return;
      }

      const text = ctx.message.text.trim();
      if (!text || text.startsWith("/")) return;

      const { state, user } = await getOrCreateTelegramContext(ctx);

      if (state.currentStep === "AWAITING_CUSTOM_TOPIC") {
        await ctx.reply("⏳ AI формирует тренировку по вашей теме...");
        await startBotSession(
          ctx,
          {
            direction: "INTERVIEW",
            format: "simulation",
            specialization: text.slice(0, 120),
            difficulty: user.currentLevel,
            customScenario: {
              title: text.slice(0, 80),
              context: text,
            },
          },
          `✍️ Своя тема: ${text.slice(0, 80)}`
        );
        return;
      }

      await processUserTurn(ctx, text, "TEXT");
    } catch (error) {
      console.error("TG text error:", error);
      const msg =
        error instanceof Error ? error.message : "Не удалось обработать ответ";
      await ctx.reply(`⚠️ ${msg}`);
    }
  });

  bot.on("message:voice", async (ctx) => {
    try {
      if (!isDatabaseConfigured()) {
        await ctx.reply("База данных Neon ещё не подключена.");
        return;
      }

      const { state } = await getOrCreateTelegramContext(ctx);
      if (!state.activeSessionId) {
        await ctx.reply(
          "Сначала выберите тренировку через кнопки меню, а затем отвечайте голосом:",
          { reply_markup: buildMainMenuKeyboard() }
        );
        return;
      }

      await ctx.reply("🎙 Распознаю голосовое сообщение...");

      const file = await ctx.getFile();
      if (!file.file_path) {
        await ctx.reply("Не удалось получить аудиофайл из Telegram.");
        return;
      }

      const fileUrl = `https://api.telegram.org/file/bot${token}/${file.file_path}`;
      const audioRes = await fetch(fileUrl);
      if (!audioRes.ok) {
        await ctx.reply("Не удалось скачать голосовое сообщение.");
        return;
      }

      const buffer = Buffer.from(await audioRes.arrayBuffer());
      const transcript = await transcribeAudioBuffer(buffer, "audio/ogg");

      await ctx.reply(`📝 Распознано: «${transcript}»`);
      await processUserTurn(ctx, transcript, "VOICE");
    } catch (error) {
      console.error("TG voice error:", error);
      const msg =
        error instanceof Error
          ? error.message
          : "Не удалось распознать голосовое сообщение";
      await ctx.reply(`⚠️ ${msg}`);
    }
  });

  return bot;
}
