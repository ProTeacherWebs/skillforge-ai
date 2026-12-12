import { NextResponse } from "next/server";
import { createSessionCookie, type SessionUser } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

export async function POST() {
  try {
    let sessionUser: SessionUser;

    if (isDatabaseConfigured()) {
      const prisma = getPrisma();
      const guest = await prisma.user.create({
        data: {
          name: "Гость (Демо)",
          isGuest: true,
          currentLevel: "middle",
        },
      });

      sessionUser = {
        id: guest.id,
        name: guest.name,
        email: null,
        isGuest: true,
        currentLevel: guest.currentLevel,
      };
    } else {
      sessionUser = {
        id: `guest_${crypto.randomUUID().slice(0, 8)}`,
        name: "Гость (Демо)",
        email: null,
        isGuest: true,
        currentLevel: "middle",
      };
    }

    await createSessionCookie(sessionUser);
    return NextResponse.json({ user: sessionUser }, { status: 201 });
  } catch (error) {
    console.error("Guest login error:", error);
    return NextResponse.json(
      { error: "Не удалось запустить гостевой режим" },
      { status: 500 }
    );
  }
}
