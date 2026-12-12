import type { SessionConfigInput } from "@/lib/ai/types";

export async function startTrainingSession(
  config: SessionConfigInput
): Promise<string> {
  const res = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });

  const data = (await res.json().catch(() => ({}))) as {
    session?: { id: string };
    error?: string;
  };

  if (!res.ok || !data.session?.id) {
    throw new Error(data.error ?? "Не удалось запустить тренировочную сессию");
  }

  return data.session.id;
}
