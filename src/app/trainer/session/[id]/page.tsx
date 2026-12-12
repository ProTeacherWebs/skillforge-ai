import { SessionWorkspace } from "@/components/trainer/session-workspace";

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
