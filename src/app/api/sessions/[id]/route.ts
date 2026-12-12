import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { handleApiError } from "@/lib/ai/session-helpers";

export async function GET(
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
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!session || session.userId !== user.id) {
      return NextResponse.json(
        { error: "Тренировочная сессия не найдена" },
        { status: 404 }
      );
    }

    return NextResponse.json({ session, messages: session.messages });
  } catch (error) {
    return handleApiError(error, "Не удалось загрузить сессию");
  }
}
