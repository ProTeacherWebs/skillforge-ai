import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { generateLearningPlan } from "@/lib/ai/engine";
import { handleApiError } from "@/lib/ai/session-helpers";
import type {
  EvaluationResult,
  GeneratedLearningPlan,
} from "@/lib/ai/types";

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ plan: null, completedCount: 0 });
    }

    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const [planRow, completedCount] = await Promise.all([
      prisma.learningPlan.findUnique({ where: { userId: user.id } }),
      prisma.trainingSession.count({
        where: { userId: user.id, status: "COMPLETED" },
      }),
    ]);

    if (!planRow) {
      return NextResponse.json({ plan: null, completedCount });
    }

    const plan: GeneratedLearningPlan & { updatedAt: string } = {
      summary:
        "План сформирован на основе ваших тренировок и обновляется по мере прогресса.",
      weakTopics:
        (planRow.weakTopicsJson as unknown as GeneratedLearningPlan["weakTopics"]) ??
        [],
      recommendations:
        (planRow.recommendationsJson as unknown as string[]) ?? [],
      roadmapSteps:
        (planRow.roadmapStepsJson as unknown as GeneratedLearningPlan["roadmapSteps"]) ??
        [],
      updatedAt: planRow.updatedAt.toISOString(),
    };

    return NextResponse.json({ plan, completedCount });
  } catch (error) {
    return handleApiError(error, "Не удалось загрузить план обучения");
  }
}

export async function POST() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "База данных Neon не настроена" },
        { status: 503 }
      );
    }

    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const completed = await prisma.trainingSession.findMany({
      where: { userId: user.id, status: "COMPLETED" },
      orderBy: { completedAt: "desc" },
      take: 15,
    });

    const summary = completed.map((s) => {
      const evalData = s.evaluationJson as unknown as
        | Partial<EvaluationResult>
        | null;
      return {
        direction: s.direction,
        format: s.format,
        methodology: s.methodology,
        specialization: s.specialization,
        score: s.score,
        weakTopics: Array.isArray(evalData?.weakTopics)
          ? evalData.weakTopics
          : [],
      };
    });

    const generated = await generateLearningPlan(user.currentLevel, summary);

    const saved = await prisma.learningPlan.upsert({
      where: { userId: user.id },
      update: {
        weakTopicsJson: generated.weakTopics as unknown as Prisma.InputJsonValue,
        recommendationsJson:
          generated.recommendations as unknown as Prisma.InputJsonValue,
        roadmapStepsJson:
          generated.roadmapSteps as unknown as Prisma.InputJsonValue,
      },
      create: {
        userId: user.id,
        weakTopicsJson: generated.weakTopics as unknown as Prisma.InputJsonValue,
        recommendationsJson:
          generated.recommendations as unknown as Prisma.InputJsonValue,
        roadmapStepsJson:
          generated.roadmapSteps as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json({
      plan: {
        ...generated,
        updatedAt: saved.updatedAt.toISOString(),
      },
      completedCount: completed.length,
    });
  } catch (error) {
    return handleApiError(error, "Не удалось сформировать план обучения с AI");
  }
}
