import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionCookie,
  hashPassword,
  type SessionUser,
} from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Имя должно содержать минимум 2 символа")
    .max(60, "Имя слишком длинное"),
  email: z.string().trim().email("Введите корректный email"),
  password: z
    .string()
    .min(6, "Пароль должен содержать минимум 6 символов")
    .max(100),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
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
            "База данных Neon ещё не подключена. Добавьте DATABASE_URL в .env или используйте гостевой демо-режим.",
        },
        { status: 503 }
      );
    }

    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Пользователь с таким email уже зарегистрирован" },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        isGuest: false,
        currentLevel: "middle",
      },
    });

    const sessionUser: SessionUser = {
      id: created.id,
      name: created.name,
      email: created.email,
      isGuest: created.isGuest,
      currentLevel: created.currentLevel,
    };

    await createSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Не удалось завершить регистрацию" },
      { status: 500 }
    );
  }
}
