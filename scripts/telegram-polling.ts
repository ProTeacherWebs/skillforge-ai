import "dotenv/config";
import { createTelegramBot } from "../src/lib/telegram/bot";

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error(
      "Ошибка: TELEGRAM_BOT_TOKEN не найден в .env. Добавьте токен бота и запустите снова."
    );
    process.exit(1);
  }

  const bot = createTelegramBot(token);
  await bot.api.deleteWebhook({ drop_pending_updates: false });
  console.log("SkillForge AI Telegram-бот запущен в локальном режиме (long-polling)...");
  await bot.start();
}

main().catch((err) => {
  console.error("Ошибка запуска бота:", err);
  process.exit(1);
});
