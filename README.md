# SkillForge AI — Тренажёр профессиональных навыков

Интерактивная платформа и Telegram-бот на базе AI для отработки навыков **продаж и маркетинга** и **подготовки к собеседованиям**.

## Основные возможности

### 1. Тренажёр продаж и маркетинга
- **12 методик:** `PAS`, `AIDA`, `BAB`, `4P`, `4U`, `FAB`, `ACCA`, `PASTOR`, `QUEST`, `SLAP`, `STAR`, `HSO`.
- **4 формата:** симуляция общения с клиентом, отработка возражений, составление продающих текстов, презентация товаров и услуг.
- **4 характера клиента:** скептичный, агрессивный, сомневающийся, заинтересованный.
- **Собственные сценарии:** описание продукта, целевой аудитории и контекста.
- **AI-разбор:** проверка соблюдения этапов методики, аргументация и улучшенный эталонный вариант ответа.

### 2. Подготовка к собеседованиям
- **5 форматов:** свободный ответ, тестирование с вариантами ответов, симуляция с уточняющими вопросами, решение практических кейсов, поиск и исправление ошибок.
- **Подготовка по конкретной вакансии:** вставьте описание позиции — AI выделит требования и проведёт целевое интервью.

### 3. Общий функционал
- Текстовый и голосовой ввод (`Web Speech API` в браузере; `Whisper` / `Gemini` в Telegram).
- Объективная оценка по 100-балльной шкале с разбивкой по критериям.
- Дашборд со статистикой, графиками динамики и работой над ошибками.
- Адаптивная сложность, персональный план обучения от AI, режим экзамена с таймером без подсказок и структурированная База знаний.

### 4. Telegram-бот и интеграция с конструктором резюме
- Встроенный Telegram-бот (`grammy`) с управлением полностью через **inline-кнопки** (выбор направления/методики/навыка, своя тема, подсказка, следующий вопрос, завершение с итогами, голосовые сообщения).
- Открытое API `POST /api/integrations/resume-gap` для приёма данных о пробелах из конструктора резюме и выдачи короткой ссылки `/resume/[token]` и deep-link в Telegram (`?start=gap_<token>`).

---

## Стек технологий
- **Frontend & API:** Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS v4, `recharts`, `next-themes`.
- **БД:** Neon PostgreSQL (serverless) + Prisma ORM 7 (`@prisma/adapter-pg`).
- **AI-провайдеры:** Groq (`openai/gpt-oss-120b` + `whisper-large-v3-turbo`) и/или Google Gemini (`@google/genai`, `gemini-2.5-flash`).
- **Telegram:** `grammy` (webhook для Vercel + long-polling для локальной разработки).
- **Тестирование:** Vitest (unit + живые E2E-тесты).

---

## Локальный запуск

1. Установите зависимости:
   ```bash
   npm install
   ```
2. Скопируйте `.env.example` в `.env` и заполните переменные:
   - `DATABASE_URL` и `DIRECT_URL` (Neon PostgreSQL)
   - `AUTH_SECRET` (случайная строка для JWT)
   - `GROQ_API_KEY` и/или `GEMINI_API_KEY`
   - `TELEGRAM_BOT_TOKEN` и `TELEGRAM_BOT_USERNAME` (для бота)
3. Примените схему базы данных к Neon:
   ```bash
   npx prisma db push
   ```
4. Запустите веб-приложение:
   ```bash
   npm run dev
   ```
5. (Опционально) Запустите Telegram-бота локально в режиме long-polling:
   ```bash
   npm run bot:dev
   ```
6. Запуск тестов (unit и E2E против запущенного сервера и БД):
   ```bash
   npm run test:unit
   npm run test:e2e
   ```

---

## Открытое API для конструктора резюме

`POST /api/integrations/resume-gap` (CORS открыт: `*`)

```json
{
  "jobTitle": "Senior Frontend Developer (React/Next.js)",
  "matchPercentage": 68,
  "missingSkills": ["GraphQL", "WebSockets", "Vitest"],
  "jobDescription": "Полный текст вакансии..."
}
```

Ответ (`201 Created`):
```json
{
  "shortCode": "a1b2c3d4",
  "webUrl": "https://your-domain.vercel.app/resume/a1b2c3d4",
  "telegramUrl": "https://t.me/your_bot?start=gap_a1b2c3d4",
  "jobTitle": "Senior Frontend Developer (React/Next.js)",
  "matchPercentage": 68,
  "missingSkills": ["GraphQL", "WebSockets", "Vitest"]
}
```

---

## Деплой на Vercel и подключение Telegram Webhook

1. Импортируйте GitHub-репозиторий `skillforge-ai` в [Vercel](https://vercel.com/new).
2. В разделе **Environment Variables** добавьте все переменные из `.env` (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AI_PROVIDER`, `GROQ_API_KEY`, `GROQ_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`, `NEXT_PUBLIC_APP_URL`).
3. Нажмите **Deploy** — команда `postinstall` автоматически сгенерирует Prisma Client, а Next.js соберёт проект.
4. После деплоя зарегистрируйте Webhook в Telegram, открыв URL:
   ```text
   https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<ВАШ_ДОМЕН>.vercel.app/api/telegram/webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>
   ```
5. Проверить готовность эндпоинта можно запросом `GET https://<ВАШ_ДОМЕН>.vercel.app/api/telegram/webhook`.
