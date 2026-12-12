import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { generateInitialTask } from "@/lib/ai/engine";
import { handleApiError } from "@/lib/ai/session-helpers";
import type { SessionConfigInput } from "@/lib/ai/types";

const createSessionSchema = z.object({
  direction: z.enum(["SALES", "INTERVIEW"]),
  format: z.string().min(1),
  methodology: z.string().nullable().optional(),
  sphere: z.string().nullable().optional(),
  specialization: z.string().nullable().optional(),
  difficulty: z.string().default("intermediate"),
  clientPersona: z.string().nullable().optional(),
  isExamMode: z.boolean().optional().default(false),
  timeLimitSec: z.number().int().positive().nullable().optional(),
  customScenario: z
    .object({
      title: z.string().optional(),
      productOrRole: z.string().optional(),
      targetAudience: z.string().optional(),
      context: z.string().optional(),
      jobDescription: z.string().optional(),
    })
    .nullable()
    .optional(),
});

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ sessions: [] });
    }
    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();
    const sessions = await prisma.trainingSession.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ sessions });
  } catch (error) {
    return handleApiError(error, "Не удалось получить список сессий");
  }
}

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "База данных Neon не настроена" },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные параметры" },
        { status: 400 }
      );
    }

    const user = await getOrCreateSessionUser();
    const data = parsed.data;

    const config: SessionConfigInput = {
      direction: data.direction,
      format: data.format,
      methodology: data.methodology ?? null,
      sphere: data.sphere ?? null,
      specialization: data.specialization ?? null,
      difficulty: data.difficulty,
      clientPersona: data.clientPersona ?? null,
      isExamMode: data.isExamMode,
      timeLimitSec: data.timeLimitSec ?? null,
      customScenario: data.customScenario ?? null,
    };

    const initialTask = await generateInitialTask(config, user.currentLevel);

    const prisma = getPrisma();
    const created = await prisma.trainingSession.create({
      data: {
        userId: user.id,
        direction: config.direction,
        format: config.format,
        methodology: config.methodology,
        sphere: config.sphere,
        specialization: config.specialization,
        difficulty: config.difficulty,
        clientPersona: config.clientPersona,
        isExamMode: Boolean(config.isExamMode),
        timeLimitSec: config.timeLimitSec,
        contextSummary:
          config.customScenario?.jobDescription ||
          config.customScenario?.context ||
          initialTask.contextSummary,
        messages: {
          create: {
            role: "AI",
            content: initialTask.openingMessage,
            inputType: "TEXT",
          },
        },
      },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    return NextResponse.json(
      { session: created, messages: created.messages },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Не удалось создать тренировочную сессию");
  }
}
