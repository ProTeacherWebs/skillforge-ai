import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { handleApiError } from "@/lib/ai/session-helpers";
import type { EvaluationResult } from "@/lib/ai/types";

function computeStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;

  const uniqueDays = Array.from(
    new Set(dates.map((d) => d.toISOString().slice(0, 10)))
  ).sort((a, b) => (a > b ? -1 : 1));

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  if (uniqueDays[0] !== todayStr && uniqueDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const curr = new Date(uniqueDays[i]).getTime();
    if (prev - curr === 86400000) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        averageScore: null,
        totalSessions: 0,
        completedSessions: 0,
        salesCount: 0,
        interviewCount: 0,
        currentLevel: "middle",
        streakDays: 0,
        chartData: [],
        weakTopics: [],
      });
    }

    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const sessions = await prisma.trainingSession.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
    });

    const completed = sessions.filter(
      (s) => s.status === "COMPLETED" && typeof s.score === "number"
    );

    const salesCount = sessions.filter((s) => s.direction === "SALES").length;
    const interviewCount = sessions.filter(
      (s) => s.direction === "INTERVIEW"
    ).length;

    const averageScore =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, s) => sum + (s.score ?? 0), 0) /
              completed.length
          )
        : null;

    const chartMap = new Map<
      string,
      { date: string; salesScores: number[]; interviewScores: number[] }
    >();

    for (const s of completed.slice(-20)) {
      const label = s.createdAt.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
      });
      const entry = chartMap.get(label) ?? {
        date: label,
        salesScores: [],
        interviewScores: [],
      };
      if (s.direction === "SALES" && s.score !== null) {
        entry.salesScores.push(s.score);
      } else if (s.direction === "INTERVIEW" && s.score !== null) {
        entry.interviewScores.push(s.score);
      }
      chartMap.set(label, entry);
    }

    const chartData = Array.from(chartMap.values()).map((entry) => ({
      date: entry.date,
      sales:
        entry.salesScores.length > 0
          ? Math.round(
              entry.salesScores.reduce((a, b) => a + b, 0) /
                entry.salesScores.length
            )
          : null,
      interview:
        entry.interviewScores.length > 0
          ? Math.round(
              entry.interviewScores.reduce((a, b) => a + b, 0) /
                entry.interviewScores.length
            )
          : null,
    }));

    const weakTopics = completed
      .filter((s) => (s.score ?? 100) < 80)
      .slice(-6)
      .reverse()
      .map((s) => {
        const evalObj = s.evaluationJson as unknown as
          | Partial<EvaluationResult>
          | null;
        const firstWeak = evalObj?.weakTopics?.[0];
        return {
          id: s.id,
          topic:
            firstWeak ||
            (s.direction === "SALES"
              ? `Отработка методики ${s.methodology ?? "PAS"} (${s.format})`
              : `${s.specialization ?? "Собеседование"} (${s.format})`),
          area: s.direction === "SALES" ? "Продажи" : "Собеседования",
          score: s.score ?? 0,
          direction: (s.direction === "INTERVIEW" ? "INTERVIEW" : "SALES") as
            | "SALES"
            | "INTERVIEW",
          format: s.format,
          methodology: s.methodology,
          sphere: s.sphere,
          specialization: s.specialization,
        };
      });

    return NextResponse.json({
      averageScore,
      totalSessions: sessions.length,
      completedSessions: completed.length,
      salesCount,
      interviewCount,
      currentLevel: user.currentLevel,
      streakDays: computeStreakDays(sessions.map((s) => s.createdAt)),
      chartData,
      weakTopics,
    });
  } catch (error) {
    return handleApiError(error, "Не удалось загрузить аналитику");
  }
}
