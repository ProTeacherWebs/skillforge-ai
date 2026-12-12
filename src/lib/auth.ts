import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

export const SESSION_COOKIE_NAME = "sf_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 14; // 14 дней

export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  isGuest: boolean;
  currentLevel: string;
}

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "dev-skillforge-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    name: user.name,
    email: user.email,
    isGuest: user.isGuest,
    currentLevel: user.currentLevel,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SEC}s`)
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub) return null;

    return {
      id: payload.sub,
      name: typeof payload.name === "string" ? payload.name : "Пользователь",
      email: typeof payload.email === "string" ? payload.email : null,
      isGuest: Boolean(payload.isGuest),
      currentLevel:
        typeof payload.currentLevel === "string"
          ? payload.currentLevel
          : "middle",
    };
  } catch {
    return null;
  }
}

export async function createSessionCookie(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function getOrCreateSessionUser(): Promise<SessionUser> {
  const existing = await getSessionUser();

  if (!isDatabaseConfigured()) {
    if (existing) return existing;
    const guest: SessionUser = {
      id: `guest_${crypto.randomUUID().slice(0, 8)}`,
      name: "Гость (Демо)",
      email: null,
      isGuest: true,
      currentLevel: "middle",
    };
    await createSessionCookie(guest);
    return guest;
  }

  const prisma = getPrisma();

  if (existing) {
    const dbUser = await prisma.user.findUnique({ where: { id: existing.id } });
    if (dbUser) {
      return {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        isGuest: dbUser.isGuest,
        currentLevel: dbUser.currentLevel,
      };
    }
  }

  const created = await prisma.user.create({
    data: {
      name: "Гость (Демо)",
      isGuest: true,
      currentLevel: "middle",
    },
  });

  const sessionUser: SessionUser = {
    id: created.id,
    name: created.name,
    email: null,
    isGuest: true,
    currentLevel: created.currentLevel,
  };
  await createSessionCookie(sessionUser);
  return sessionUser;
}
