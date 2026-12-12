import {
  SessionWorkspace,
  type WorkspaceMessage,
} from "@/components/trainer/session-workspace";
import { getSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import type { EvaluationResult } from "@/lib/ai/types";

interface SessionPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getString(
  value: string | string[] | undefined,
  fallback: string
): string {
  if (typeof value === "string" && value.length > 0) return value;
  return fallback;
}

export default async function SessionPage({
  params,
  searchParams,
}: SessionPageProps) {
  const { id } = await params;
  const query = await searchParams;

  const isPreviewId =
    id.endsWith("-preview") ||
    id.startsWith("kb-") ||
    id.startsWith("retry-") ||
    id.startsWith("plan-") ||
    id.startsWith("sess-") ||
    id.startsWith("sc-");

  if (!isPreviewId && isDatabaseConfigured()) {
    const user = await getSessionUser();
    const prisma = getPrisma();
    const dbSession = await prisma.trainingSession.findUnique({
      where: { id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (dbSession && (!user || dbSession.userId === user.id)) {
      const mappedMessages: WorkspaceMessage[] = dbSession.messages
        .filter((m) => m.role === "AI" || m.role === "USER")
        .map((m) => ({
          id: m.id,
          role: m.role === "USER" ? "user" : "ai",
          content: m.content,
          inputType: m.inputType === "VOICE" ? "voice" : "text",
          stepScore: m.stepScore,
          feedback: m.feedback,
          timestamp: m.createdAt.toLocaleTimeString("ru-RU", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }));

      const savedEval =
        dbSession.status === "COMPLETED" && dbSession.evaluationJson
          ? (dbSession.evaluationJson as unknown as EvaluationResult)
          : null;

      return (
        <SessionWorkspace
          sessionId={dbSession.id}
          isPersisted
          direction={dbSession.direction === "INTERVIEW" ? "interview" : "sales"}
          methodologyId={dbSession.methodology ?? "PAS"}
          formatId={dbSession.format}
          personaId={dbSession.clientPersona ?? undefined}
          sphere={dbSession.sphere ?? undefined}
          spec={dbSession.specialization ?? undefined}
          isExam={dbSession.isExamMode}
          examMinutes={
            dbSession.timeLimitSec ? Math.round(dbSession.timeLimitSec / 60) : 20
          }
          initialView={
            getString(query.view, savedEval ? "evaluation" : "chat") ===
            "evaluation"
              ? "evaluation"
              : "chat"
          }
          initialMessages={mappedMessages}
          initialEvaluation={savedEval}
        />
      );
    }
  }

  const direction =
    getString(query.direction, "sales") === "interview" ? "interview" : "sales";
  const methodologyId = getString(query.methodology, "PAS");
  const formatId = getString(
    query.format,
    direction === "sales" ? "simulation" : "free_answer"
  );
  const personaId = getString(query.persona, "skeptical");
  const sphere = getString(query.sphere, "B2B SaaS");
  const spec = getString(query.spec, "Frontend (React / Next.js)");
  const isExam = getString(query.exam, "0") === "1";
  const examMinutes = Number(getString(query.minutes, "20")) || 20;
  const initialView =
    getString(query.view, "chat") === "evaluation" ? "evaluation" : "chat";

  return (
    <SessionWorkspace
      sessionId={id}
      isPersisted={false}
      direction={direction}
      methodologyId={methodologyId}
      formatId={formatId}
      personaId={personaId}
      sphere={sphere}
      spec={spec}
      isExam={isExam}
      examMinutes={examMinutes}
      initialView={initialView}
    />
  );
}
