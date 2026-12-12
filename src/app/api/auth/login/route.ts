import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionCookie,
  verifyPassword,
  type SessionUser,
} from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

const loginSchema = z.object({
  email: z.string().trim().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            "База данных Neon ещё не подключена. Используйте гостевой демо-режим или настройте DATABASE_URL в .env.",
        },
        { status: 503 }
      );
    }

    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: "Неверный email или пароль" },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(
      parsed.data.password,
      user.passwordHash
    );
    if (!isValid) {
      return NextResponse.json(
        { error: "Неверный email или пароль" },
        { status: 401 }
      );
    }

    const sessionUser: SessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      isGuest: user.isGuest,
      currentLevel: user.currentLevel,
    };

    await createSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Не удалось выполнить вход" },
      { status: 500 }
    );
  }
}
