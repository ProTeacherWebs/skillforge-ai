import { NextResponse } from "next/server";
import { webhookCallback } from "grammy";
import {
  createTelegramBot,
  isTelegramConfigured,
} from "@/lib/telegram/bot";

export async function GET() {
  return NextResponse.json({
    ok: true,
    configured: isTelegramConfigured(),
  });
}

export async function POST(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN не задан на сервере" },
      { status: 503 }
    );
  }

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (secret) {
    const incomingSecret = req.headers.get("x-telegram-bot-api-secret-token");
    if (incomingSecret !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const bot = createTelegramBot(token);
  const handler = webhookCallback(bot, "std/http");
  return handler(req);
}
