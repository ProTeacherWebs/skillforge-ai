import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { handleApiError } from "@/lib/ai/session-helpers";

const createScenarioSchema = z.object({
  direction: z.enum(["SALES", "INTERVIEW"]),
  title: z.string().trim().min(2, "Укажите название сценария").max(120),
  productOrRole: z
    .string()
    .trim()
    .min(2, "Укажите продукт, услугу или позицию")
    .max(200),
  targetAudience: z.string().trim().max(240).optional().default("Не указана"),
  context: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default("Стандартный тренировочный контекст"),
  jobDescription: z.string().trim().max(6000).nullable().optional(),
});

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ scenarios: [] });
    }
    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const scenarios = await prisma.customScenario.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ scenarios });
  } catch (error) {
    return handleApiError(error, "Не удалось загрузить пользовательские сценарии");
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
    const parsed = createScenarioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
        { status: 400 }
      );
    }

    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const scenario = await prisma.customScenario.create({
      data: {
        userId: user.id,
        direction: parsed.data.direction,
        title: parsed.data.title,
        productOrRole: parsed.data.productOrRole,
        targetAudience: parsed.data.targetAudience || "Не указана",
        context: parsed.data.context || "Стандартный тренировочный контекст",
        jobDescription: parsed.data.jobDescription ?? null,
      },
    });

    return NextResponse.json({ scenario }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Не удалось сохранить сценарий");
  }
}
