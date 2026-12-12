import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const resumeGapSchema = z.object({
  jobTitle: z
    .string()
    .trim()
    .min(2, "Укажите должность (минимум 2 символа)")
    .max(200),
  matchPercentage: z.number().min(0).max(100),
  missingSkills: z
    .array(z.string().trim().min(1))
    .min(1, "Укажите хотя бы один недостающий навык")
    .max(30),
  jobDescription: z
    .string()
    .trim()
    .min(10, "Добавьте описание вакансии (минимум 10 символов)")
    .max(12000),
});

function resolveAppBaseUrl(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  const host = req.headers.get("host") || "localhost:3000";
  const proto = host.includes("localhost") || host.startsWith("127.")
    ? "http"
    : "https";
  return `${proto}://${host}`;
}

function buildTelegramUrl(shortCode: string): string | null {
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(
    /^@/,
    ""
  );
  if (!botUsername) return null;
  return `https://t.me/${botUsername}?start=gap_${shortCode}`;
}

function generateShortCode(): string {
  return crypto.randomBytes(5).toString("hex").slice(0, 8);
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "База данных Neon не настроена" },
        { status: 503, headers: CORS_HEADERS }
      );
    }

    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code")?.trim();
    if (!code) {
      return NextResponse.json(
        { error: "Параметр code обязателен" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const prisma = getPrisma();
    const record = await prisma.resumeGapToken.findUnique({
      where: { shortCode: code },
    });

    if (!record) {
      return NextResponse.json(
        { error: "Токен не найден" },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        shortCode: record.shortCode,
        jobTitle: record.jobTitle,
        matchPercentage: record.matchPercentage,
        missingSkills: record.missingSkills,
        jobDescription: record.jobDescription,
        webUrl: `${resolveAppBaseUrl(req)}/resume/${record.shortCode}`,
        telegramUrl: buildTelegramUrl(record.shortCode),
      },
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("Resume gap GET error:", error);
    return NextResponse.json(
      { error: "Ошибка чтения токена" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function POST(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { error: "База данных Neon не настроена" },
        { status: 503, headers: CORS_HEADERS }
      );
    }

    const body = await req.json();
    const parsed = resumeGapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некорректные данные" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const prisma = getPrisma();
    let shortCode = generateShortCode();

    for (let attempt = 0; attempt < 3; attempt++) {
      const exists = await prisma.resumeGapToken.findUnique({
        where: { shortCode },
        select: { id: true },
      });
      if (!exists) break;
      shortCode = generateShortCode();
    }

    const created = await prisma.resumeGapToken.create({
      data: {
        shortCode,
        jobTitle: parsed.data.jobTitle,
        matchPercentage: Math.round(parsed.data.matchPercentage),
        missingSkills: parsed.data.missingSkills,
        jobDescription: parsed.data.jobDescription,
      },
    });

    const appBaseUrl = resolveAppBaseUrl(req);

    return NextResponse.json(
      {
        shortCode: created.shortCode,
        webUrl: `${appBaseUrl}/resume/${created.shortCode}`,
        telegramUrl: buildTelegramUrl(created.shortCode),
        jobTitle: created.jobTitle,
        matchPercentage: created.matchPercentage,
        missingSkills: created.missingSkills,
      },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("Resume gap POST error:", error);
    return NextResponse.json(
      { error: "Не удалось создать ссылку для тренировки" },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
