import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateSessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";
import { generateNextTurn } from "@/lib/ai/engine";
import { dbSessionToConfig, handleApiError } from "@/lib/ai/session-helpers";

const messageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Ответ не может быть пустым")
    .max(8000, "Ответ слишком длинный"),
  inputType: z.enum(["TEXT", "VOICE"]).default("TEXT"),
});

export async function POST(
  req: Request,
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
    const body = await req.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректное сообщение" },
        { status: 400 }
      );
    }

    const user = await getOrCreateSessionUser();
    const prisma = getPrisma();

    const session = await prisma.trainingSession.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });

    if (!session || session.userId !== user.id) {
      return NextResponse.json({ error: "Сессия не найдена" }, { status: 404 });
    }

    if (session.status === "COMPLETED") {
      return NextResponse.json(
        { error: "Сессия уже завершена" },
        { status: 400 }
      );
    }

    const userMessage = await prisma.sessionMessage.create({
      data: {
        sessionId: session.id,
        role: "USER",
        content: parsed.data.content,
        inputType: parsed.data.inputType,
      },
    });

    const history = [
      ...session.messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "USER", content: userMessage.content },
    ];

    const turn = await generateNextTurn(
      dbSessionToConfig(session),
      user.currentLevel,
      history
    );

    const aiMessage = await prisma.sessionMessage.create({
      data: {
        sessionId: session.id,
        role: "AI",
        content: turn.aiReply,
        inputType: "TEXT",
        stepScore: turn.stepScore,
        feedback: turn.feedback,
      },
    });

    return NextResponse.json({ userMessage, aiMessage });
  } catch (error) {
    return handleApiError(error, "Не удалось получить ответ AI-тренажёра");
  }
}
