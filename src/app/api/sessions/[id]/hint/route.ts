import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { generateSessionHint } from "@/lib/ai/engine";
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

    if (session.isExamMode) {
      return NextResponse.json(
        { error: "Подсказки отключены в режиме экзамена" },
        { status: 403 }
      );
    }

    const hint = await generateSessionHint(
      dbSessionToConfig(session),
      user.currentLevel,
      session.messages.map((m) => ({ role: m.role, content: m.content }))
    );

    return NextResponse.json({ hint });
  } catch (error) {
    return handleApiError(error, "Не удалось сгенерировать подсказку");
  }
}
