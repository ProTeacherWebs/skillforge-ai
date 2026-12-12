import { NextResponse } from "next/server";
import { AiConfigError, AiProviderError } from "@/lib/ai/client";
import type { SessionConfigInput } from "@/lib/ai/types";

interface DbSessionLike {
  direction: string;
  format: string;
  methodology: string | null;
  sphere: string | null;
  specialization: string | null;
  difficulty: string;
  clientPersona: string | null;
  isExamMode: boolean;
  timeLimitSec: number | null;
  contextSummary: string | null;
}

export function dbSessionToConfig(session: DbSessionLike): SessionConfigInput {
  return {
    direction: session.direction === "INTERVIEW" ? "INTERVIEW" : "SALES",
    format: session.format,
    methodology: session.methodology,
    sphere: session.sphere,
    specialization: session.specialization,
    difficulty: session.difficulty,
    clientPersona: session.clientPersona,
    isExamMode: session.isExamMode,
    timeLimitSec: session.timeLimitSec,
    customScenario: session.contextSummary
      ? { context: session.contextSummary }
      : null,
  };
}

export function handleApiError(error: unknown, fallbackMessage: string) {
  if (error instanceof AiConfigError) {
    return NextResponse.json({ error: error.message }, { status: 503 });
  }
  if (error instanceof AiProviderError) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }
  console.error(fallbackMessage, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
