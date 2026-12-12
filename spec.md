# SPEC: Техническая спецификация SkillForge AI

## 1. Технологический стек
- **Фреймворк**: Next.js 15+ (App Router, React 19, TypeScript, Server Actions + Route Handlers).
- **Стилизация и UI**: Tailwind CSS v4, CSS-переменные для светлой и тёмной тем (`next-themes`), иконки `lucide-react`, графики `recharts`.
- **База данных**: Neon PostgreSQL (облачная serverless БД, бесплатный тариф) + Prisma ORM (`DATABASE_URL` с connection pooling для runtime и `DIRECT_URL` для миграций).
- **Аутентификация**: Лёгкая сессионная аутентификация (NextAuth / Auth.js или JWT + HttpOnly cookies с поддержкой гостевого демо-входа и привязки Telegram).
- **AI-провайдер**: Google Gemini API (`@google/genai`, бесплатный tier `gemini-2.5-flash` / `gemini-2.0-flash`) с абстракцией под OpenAI-compatible endpoint (через env-переменные на сервере).
- **Распознавание речи**:
  - Web: браузерный `Web Speech API` (`SpeechRecognition`) для мгновенного бесплатного распознавания речи в реальном времени.
  - Telegram: обработка голосовых сообщений (`.ogg`) через Gemini Multimodal API (аудио -> текст/анализ).
- **Telegram-бот**: `grammy` (нативная поддержка Next.js App Router webhook `POST /api/telegram/webhook` и локального `bot.start()`).
- **Деплой**: Vercel (Serverless Functions, Edge-ready роуты, Cron/Webhook без доработок).

---

## 2. Архитектура приложения

```text
src/
├── app/
│   ├── (auth)/                 # Вход / регистрация
│   ├── (dashboard)/            # Основной кабинет (Дашборд, История, План обучения, База знаний, Сценарии)
│   ├── trainer/
│   │   ├── sales/              # Тренажёр продаж и маркетинга (12 методик)
│   │   ├── interview/          # Подготовка к собеседованиям (5 форматов + по вакансии)
│   │   ├── exam/               # Режим экзамена с таймером
│   │   └── session/[id]/       # Активная игровая сессия / разбор результатов
│   ├── resume/[token]/         # Точка входа по короткой ссылке из конструктора резюме
│   └── api/
│       ├── auth/               # Аутентификация
│       ├── sessions/           # Создание, шаг диалога, завершение, оценка
│       ├── scenarios/          # CRUD пользовательских сценариев
│       ├── learning-plan/      # Генерация и обновление персонального плана
│       ├── analytics/          # Данные для дашборда и графиков
│       ├── integrations/
│       │   └── resume-gap/     # Открытое API для внешнего конструктора резюме
│       └── telegram/
│           └── webhook/        # Webhook для Telegram-бота
├── lib/
│   ├── ai/                     # Промпты, генератор заданий, оценщик (100 баллов), адаптивность
│   ├── telegram/               # Логика бота, inline-клавиатуры, state machine
│   ├── db.ts                   # Prisma Client singleton
│   └── knowledge-base.ts       # Структурированная база знаний (12 методик + форматы)
└── components/
    ├── ui/                     # Базовые UI-компоненты (кнопки, карточки, табы, модалки)
    ├── layout/                 # Сайдбар, хедер, переключатель темы
    ├── trainer/                # Чат-симулятор, голосовой ввод, таймер, карточка оценки
    └── dashboard/              # Графики прогресса, слабые темы, план обучения
```

---

## 3. Схема базы данных (Prisma / PostgreSQL)

### Основные модели:
1. **`User`**:
   - `id`, `email`, `name`, `passwordHash`, `telegramId` (unique, nullable), `currentLevel` (adaptive difficulty), `createdAt`.
2. **`TrainingSession`**:
   - `id`, `userId`, `direction` (`SALES` | `INTERVIEW`), `format`, `methodology` (для продаж: `PAS`, `AIDA`, ...), `sphere` / `specialization`, `difficulty`, `clientPersona` (nullable), `isExamMode` (boolean), `timeLimitSec` (nullable), `status` (`ACTIVE` | `COMPLETED`), `score` (0–100, nullable), `evaluationJson` (критерии, сильные/слабые стороны, улучшенный ответ), `contextSummary`, `createdAt`, `completedAt`.
3. **`SessionMessage`**:
   - `id`, `sessionId`, `role` (`SYSTEM` | `AI` | `USER`), `content`, `inputType` (`TEXT` | `VOICE`), `stepScore` (nullable), `feedback` (nullable), `createdAt`.
4. **`CustomScenario`**:
   - `id`, `userId`, `direction`, `title`, `productOrRole`, `targetAudience`, `context`, `jobDescription` (nullable), `createdAt`.
5. **`LearningPlan`**:
   - `id`, `userId`, `weakTopicsJson`, `recommendationsJson`, `roadmapStepsJson`, `updatedAt`.
6. **`ResumeGapToken`**:
   - `id`, `shortCode` (unique, 8 символов), `jobTitle`, `matchPercentage`, `missingSkills` (String[]), `jobDescription`, `usedByUserId` (nullable), `createdAt`.
7. **`TelegramState`**:
   - `chatId` (PK), `userId` (nullable), `currentStep`, `selectedDirection`, `selectedSkill`, `activeSessionId` (nullable), `payloadJson`, `updatedAt`.

---

## 4. Ключевые API-контракты

### 4.1. Открытое API для конструктора резюме
`POST /api/integrations/resume-gap`
- **Request Body**:
  ```json
  {
    "jobTitle": "Frontend Developer (React/Next.js)",
    "matchPercentage": 64,
    "missingSkills": ["GraphQL", "WebSockets", "Unit Testing (Vitest)"],
    "jobDescription": "Полный текст вакансии..."
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "shortCode": "a8f3k9x2",
    "webUrl": "https://<domain>/resume/a8f3k9x2",
    "telegramUrl": "https://t.me/<bot_username>?start=gap_a8f3k9x2"
  }
  ```

### 4.2. Сессия тренировки
- `POST /api/sessions` — создаёт сессию, генерирует первое задание/вопрос с учётом адаптивной сложности.
- `POST /api/sessions/[id]/message` — отправляет ответ пользователя (текст или расшифровка голоса), AI сохраняет контекст, задаёт уточняющий вопрос или выставляет промежуточный фидбек.
- `POST /api/sessions/[id]/complete` — завершает сессию, выставляет итоговую оценку 0–100 с аргументацией, обновляет статистику, слабые темы и адаптивный уровень.

### 4.3. Telegram Webhook
- `POST /api/telegram/webhook` — принимает updates от Telegram, обрабатывает `callback_query` (inline-кнопки) и текстовые/голосовые сообщения.
