import { NextResponse } from "next/server";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { handleApiError } from "@/lib/ai/session-helpers";

export async function DELETE(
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

    const existing = await prisma.customScenario.findUnique({
      where: { id },
    });

    if (!existing || existing.userId !== user.id) {
      return NextResponse.json(
        { error: "Сценарий не найден" },
        { status: 404 }
      );
    }

    await prisma.customScenario.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error, "Не удалось удалить сценарий");
  }
}
