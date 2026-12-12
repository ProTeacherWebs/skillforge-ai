import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getOrCreateSessionUser, createSessionCookie } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import {
  computeAdaptiveLevel,
  evaluateTrainingSession,
} from "@/lib/ai/engine";
import { dbSessionToConfig, handleApiError } from "@/lib/ai/session-helpers";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "База данных Neon не настроена" },
        { status: 503 }
      );
    }

    const { id } = await context.params;
    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const session = await prisma.trainingSession.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    if (!session || session.userId !== user.id) {
      return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    }

    if (session.status === "COMPLETED" && session.evaluationJson) {
      return NextResponse.json({
        session,
        evaluation: session.evaluationJson,
      });
    }

    const evaluation = await evaluateTrainingSession(
      dbSessionToConfig(session),
      user.currentLevel,
      session.messages.map((m) => ({ role: m.role, content: m.content }))
    );

    const updatedSession = await prisma.trainingSession.update({
      where: { id: session.id },
      data: {
        status: "COMPLETED",
        score: evaluation.overallScore,
        evaluationJson: evaluation as unknown as Prisma.InputJsonValue,
        completedAt: new Date(),
      },
    });

    const recentCompleted = await prisma.trainingSession.findMany({
      where: { userId: user.id, status: "COMPLETED", score: { not: null } },
      orderBy: { completedAt: "desc" },
      take: 5,
      select: { score: true },
    });

    const recentScores = recentCompleted
      .map((s) => s.score)
      .filter((s): s is number => typeof s === "number");

    const nextLevel = computeAdaptiveLevel(user.currentLevel, recentScores);
    if (nextLevel !== user.currentLevel) {
      await prisma.user.update({
        where: { id: user.id },
        data: { currentLevel: nextLevel },
      });
      await createSessionCookie({ ...user, currentLevel: nextLevel });
    }

    return NextResponse.json({
      session: updatedSession,
      evaluation,
      currentLevel: nextLevel,
    });
  } catch (error) {
    return handleApiError(error, "Не удалось оценить тренировочную сессию");
  }
}
