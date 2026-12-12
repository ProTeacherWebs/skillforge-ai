"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Timer,
  XCircle,
} from "lucide-react";
import {
  CLIENT_PERSONAS,
  INTERVIEW_FORMATS,
  SALES_FORMATS,
  SALES_METHODOLOGIES,
} from "@/lib/constants";
import type { EvaluationResult } from "@/lib/ai/types";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export interface WorkspaceMessage {
  id: string;
  role: "ai" | "user";
  content: string;
  inputType?: "text" | "voice";
  stepScore?: number | null;
  feedback?: string | null;
  timestamp: string;
}

export interface SessionWorkspaceProps {
  sessionId: string;
  isPersisted?: boolean;
  direction: "sales" | "interview";
  methodologyId: string;
  formatId: string;
  personaId?: string;
  sphere?: string;
  spec?: string;
  isExam: boolean;
  examMinutes: number;
  initialView?: "chat" | "evaluation";
  initialMessages?: WorkspaceMessage[];
  initialEvaluation?: EvaluationResult | null;
}

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SessionWorkspace({
  sessionId,
  isPersisted = false,
  direction,
  methodologyId,
  formatId,
  personaId,
  sphere,
  spec,
  isExam,
  examMinutes,
  initialView = "chat",
  initialMessages,
  initialEvaluation = null,
}: SessionWorkspaceProps) {
  const methodology =
    SALES_METHODOLOGIES.find((m) => m.id === methodologyId) ??
    SALES_METHODOLOGIES[0];
  const salesFormat = SALES_FORMATS.find((f) => f.id === formatId);
  const interviewFormat = INTERVIEW_FORMATS.find((f) => f.id === formatId);
  const persona = CLIENT_PERSONAS.find((p) => p.id === personaId);

  const fallbackPrompt =
    direction === "sales"
      ? `Контекст (${sphere ?? "B2B SaaS"}): Клиент${
          persona ? ` (${persona.name.toLowerCase()})` : ""
        } говорит: «Мы уже работаем с текущим подрядчиком, менять процессы сейчас слишком дорого и рискованно. Зачем нам вообще ваше решение?»\n\nСформулируйте ответ по методике ${methodology.name}.`
      : `Добрый день! Начинаем собеседование (${
          spec ?? "Frontend (React / Next.js)"
        }, формат: ${
          interviewFormat?.name ?? "Симуляция"
        }).\n\nВопрос 1: Расскажите, как вы диагностируете и устраняете падение производительности веб-приложения при росте нагрузки на API и клиентский рендеринг?`;

  const [messages, setMessages] = React.useState<WorkspaceMessage[]>(
    initialMessages && initialMessages.length > 0
      ? initialMessages
      : [
          {
            id: "m-1",
            role: "ai",
            content: fallbackPrompt,
            timestamp: "Сейчас",
          },
        ]
  );

  const [draft, setDraft] = React.useState("");
  const [usedVoiceForDraft, setUsedVoiceForDraft] = React.useState(false);
  const [hintText, setHintText] = React.useState<string | null>(null);
  const [view, setView] = React.useState<"chat" | "evaluation">(
    initialEvaluation ? "evaluation" : initialView
  );
  const [evaluation, setEvaluation] = React.useState<EvaluationResult | null>(
    initialEvaluation
  );
  const [secondsLeft, setSecondsLeft] = React.useState(examMinutes * 60);
  const [isSending, setIsSending] = React.useState(false);
  const [isEvaluating, setIsEvaluating] = React.useState(false);
  const [isLoadingHint, setIsLoadingHint] = React.useState(false);
  const [apiError, setApiError] = React.useState<string | null>(null);

  const speech = useSpeechRecognition({
    lang: "ru-RU",
    onTranscript: (finalText) => {
      setUsedVoiceForDraft(true);
      setDraft((prev) => (prev ? `${prev.trimEnd()} ${finalText}` : finalText));
    },
  });

  const handleComplete = React.useCallback(async () => {
    if (speech.isListening) speech.stop();
    setApiError(null);

    if (!isPersisted) {
      setView("evaluation");
      return;
    }

    setIsEvaluating(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/complete`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error ?? "Не удалось оценить сессию");
        return;
      }
      setEvaluation(data.evaluation as EvaluationResult);
      setView("evaluation");
    } catch {
      setApiError("Ошибка сети при оценке тренировки");
    } finally {
      setIsEvaluating(false);
    }
  }, [isPersisted, sessionId, speech]);

  React.useEffect(() => {
    if (!isExam || view === "evaluation") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void handleComplete();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isExam, view, handleComplete]);

  const handleSend = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSending || isEvaluating) return;

    if (speech.isListening) speech.stop();
    setApiError(null);

    const inputType = usedVoiceForDraft ? "voice" : "text";

    if (!isPersisted) {
      const userMsg: WorkspaceMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: trimmed,
        inputType,
        timestamp: "Только что",
      };

      const followUp: WorkspaceMessage = {
        id: `a-${Date.now() + 1}`,
        role: "ai",
        content:
          direction === "sales"
            ? "Уточняющая реплика клиента: «Хорошо, но какие конкретно цифры и гарантии вы можете назвать на первый месяц внедрения? И кто будет обучать команду?»"
            : "Спасибо за ответ! Уточняющий вопрос: какие метрики вы зафиксируете в первую очередь и какой компромисс выберете, если бюджет на инфраструктуру ограничен?",
        timestamp: "Только что",
      };

      setMessages((prev) => [...prev, userMsg, followUp]);
      setDraft("");
      setUsedVoiceForDraft(false);
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: trimmed,
          inputType: usedVoiceForDraft ? "VOICE" : "TEXT",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error ?? "Не удалось отправить сообщение");
        return;
      }

      const userMsg: WorkspaceMessage = {
        id: data.userMessage.id,
        role: "user",
        content: data.userMessage.content,
        inputType:
          data.userMessage.inputType === "VOICE" ? "voice" : "text",
        timestamp: "Только что",
      };

      const aiMsg: WorkspaceMessage = {
        id: data.aiMessage.id,
        role: "ai",
        content: data.aiMessage.content,
        stepScore: data.aiMessage.stepScore ?? null,
        feedback: data.aiMessage.feedback ?? null,
        timestamp: "Только что",
      };

      setMessages((prev) => [...prev, userMsg, aiMsg]);
      setDraft("");
      setUsedVoiceForDraft(false);
      setHintText(null);
    } catch {
      setApiError("Ошибка сети при обращении к AI-тренажёру");
    } finally {
      setIsSending(false);
    }
  };

  const handleToggleHint = async () => {
    if (hintText) {
      setHintText(null);
      return;
    }

    if (!isPersisted) {
      setHintText(
        direction === "sales"
          ? `Сначала признайте позицию клиента, затем раскройте этап «${methodology.steps[0]}» и переходите к измеримой выгоде.`
          : "Разбейте ответ на 3 уровня: диагностика, быстрые победы с минимальным бюджетом и долгосрочная архитектура."
      );
      return;
    }

    setIsLoadingHint(true);
    setApiError(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}/hint`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error ?? "Не удалось получить подсказку");
        return;
      }
      setHintText(data.hint);
    } catch {
      setApiError("Ошибка сети при загрузке подсказки");
    } finally {
      setIsLoadingHint(false);
    }
  };

  const criteriaItems =
    direction === "sales"
      ? methodology.steps
      : [
          "Прямой структурированный вывод в начале ответа",
          "Техническая или предметная точность терминов",
          "Учёт граничных случаев и рисков",
          "Измеримые метрики и практические примеры",
        ];

  const activeEvaluation: EvaluationResult = evaluation ?? {
    overallScore: 82,
    summary:
      "Демонстрационная оценка. Подключите GEMINI_API_KEY в .env и запускайте реальные сессии для персонализированного разбора.",
    criteria: [
      { name: "Соблюдение методики / структуры", score: 85, comment: "Этапы выдержаны логично" },
      { name: "Аргументация и конкретика", score: 78, comment: "Добавьте измеримые метрики" },
      { name: "Работа с возражениями / уточнениями", score: 84, comment: "Уверенный тон" },
      { name: "Ясность и фокус на результате", score: 81, comment: "Чёткий следующий шаг" },
    ],
    methodologyChecklist: criteriaItems.map((step, i) => ({
      step,
      passed: i !== 1,
      note: i !== 1 ? "Отражено в ответе" : "Стоит усилить фактами и цифрами",
    })),
    strengths: [
      "Уверенное удержание контекста и вежливый тон",
      "Чёткая аргументация бизнес-ценности для собеседника",
      "Хороший переход к следующему шагу диалога",
    ],
    weaknesses: [
      "Недостаточно усилена цена бездействия / риски",
      "Стоит добавить 1–2 конкретные измеримые метрики или кейс",
    ],
    recommendations: [
      "Фиксируйте измеримый эффект в часах или деньгах до предложения решения",
    ],
    improvedAnswer:
      direction === "sales"
        ? "«Понимаю осторожность при смене подрядчика — перенос процессов всегда кажется риском. Однако за каждый месяц работы со старым подходом команда теряет около 18 часов на ручную сверку и упускает горячие лиды в первые 15 минут. Мы берём миграцию на себя за 3 дня без остановки текущих сделок: на примере похожего B2B-клиента окупаемость наступила за 5 недель. Давайте проведём 15-минутный аудит на вашем тестовом кейсе?»"
        : "«Чтобы системно устранить деградацию, я разделю диагностику на три слоя: профилирование клиентского бандла и Core Web Vitals, трассировка медленных SQL-запросов (EXPLAIN ANALYZE) и проверка кэш-промахов. В первую очередь фиксирую p95 latency и ошибку 5xx, а при ограниченном бюджете начинаю с оптимизации индексов и кэширования горячих ответов на уровне CDN/Redis.»",
    weakTopics: [],
    suggestedNextLevel: "intermediate",
  };

  return (
    <div className="space-y-5">
      {/* Верхняя панель сессии */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={
                direction === "sales" ? "/trainer/sales" : "/trainer/interview"
              }
            >
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" />
                <span>Назад</span>
              </Button>
            </Link>
            <Badge variant="accent" className="font-mono">
              {direction === "sales" ? methodology.name : "INTERVIEW"}
            </Badge>
            <span className="text-sm font-semibold text-ink">
              {direction === "sales"
                ? salesFormat?.name ?? "Тренировка продаж"
                : `${spec ?? "Специализация"} · ${
                    interviewFormat?.name ?? "Собеседование"
                  }`}
            </span>
            {persona && <Badge variant="outline">Клиент: {persona.name}</Badge>}
            {isPersisted && (
              <Badge variant="success" className="text-[11px]">
                AI Live
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isExam && (
              <Badge
                variant={secondsLeft < 120 ? "danger" : "warm"}
                className="gap-1.5 px-3 py-1 font-mono text-xs"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>{formatClock(secondsLeft)}</span>
              </Badge>
            )}
            {view === "chat" ? (
              <Button
                variant="primary"
                size="sm"
                disabled={isEvaluating || isSending}
                onClick={handleComplete}
              >
                {isEvaluating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Award className="h-4 w-4" />
                )}
                <span>
                  {isEvaluating ? "Оцениваем..." : "Завершить и оценить"}
                </span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setView("chat")}
              >
                Вернуться к диалогу
              </Button>
            )}
          </div>
        </div>
      </Card>

      {apiError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-red-500/10 p-4 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {view === "evaluation" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Итоговая оценка сессии</CardTitle>
                  <CardDescription>{activeEvaluation.summary}</CardDescription>
                </div>
                <div className="flex items-baseline gap-1 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-2">
                  <span className="font-mono text-3xl font-bold text-accent">
                    {activeEvaluation.overallScore}
                  </span>
                  <span className="font-mono text-sm text-muted">/ 100</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-subtle/40 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Сильные стороны</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
                    {activeEvaluation.strengths.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-line bg-subtle/40 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-warm">
                    <XCircle className="h-4 w-4" />
                    <span>Зоны роста</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
                    {activeEvaluation.weaknesses.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {activeEvaluation.methodologyChecklist.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Проверка соблюдения методики и структуры
                  </div>
                  <div className="space-y-2">
                    {activeEvaluation.methodologyChecklist.map((row) => (
                      <div
                        key={row.step}
                        className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/40 p-3 text-xs"
                      >
                        {row.passed ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-warm" />
                        )}
                        <div>
                          <div className="font-semibold text-ink">
                            {row.step}
                          </div>
                          {row.note && (
                            <div className="mt-0.5 text-muted">{row.note}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                  <Sparkles className="h-4 w-4" />
                  <span>Улучшенный эталонный вариант ответа</span>
                </div>
                <div className="rounded-2xl border border-accent/30 bg-accent-soft/35 p-4 text-sm leading-relaxed text-ink">
                  {activeEvaluation.improvedAnswer}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Детализация критериев</CardTitle>
              <CardDescription>
                Разбивка итоговых {activeEvaluation.overallScore} баллов
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeEvaluation.criteria.map((row) => (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex justify-between gap-2 text-xs">
                    <span className="font-medium text-ink">{row.name}</span>
                    <span className="font-mono font-semibold text-accent">
                      {row.score}/100
                    </span>
                  </div>
                  <Progress value={row.score} />
                  {row.comment && (
                    <p className="text-[11px] text-muted">{row.comment}</p>
                  )}
                </div>
              ))}
              <div className="pt-2">
                <Link href="/history">
                  <Button variant="outline" className="w-full">
                    Перейти к истории тренировок
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Область диалога */}
          <Card className="flex flex-col lg:col-span-2">
            <CardContent className="flex flex-1 flex-col justify-between p-5">
              <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
                {messages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={cn(
                        "flex flex-col",
                        isUser ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line",
                          isUser
                            ? "bg-accent text-white dark:text-[#0B1211]"
                            : "border border-line bg-subtle/60 text-ink"
                        )}
                      >
                        {msg.content}
                      </div>
                      {!isExam && msg.feedback && (
                        <div className="mt-1.5 max-w-[88%] rounded-xl border border-accent/25 bg-accent-soft/25 px-3 py-2 text-xs text-ink">
                          <span className="font-semibold text-accent">
                            Оценка шага{" "}
                            {msg.stepScore !== null &&
                            msg.stepScore !== undefined
                              ? `(${msg.stepScore}/100): `
                              : ": "}
                          </span>
                          <span>{msg.feedback}</span>
                        </div>
                      )}
                      <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-muted">
                        <span>{isUser ? "Ваш ответ" : "AI-тренажёр"}</span>
                        {msg.inputType === "voice" && (
                          <Badge
                            variant="outline"
                            className="px-1.5 py-0 text-[10px]"
                          >
                            Голос
                          </Badge>
                        )}
                        <span>• {msg.timestamp}</span>
                      </div>
                    </div>
                  );
                })}
                {isSending && (
                  <div className="flex items-center gap-2 text-xs text-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    <span>AI-тренажёр анализирует ответ и готовит реплику...</span>
                  </div>
                )}
              </div>

              {hintText && !isExam && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-ink">
                  <span className="font-semibold text-warm">Подсказка AI: </span>
                  {hintText}
                </div>
              )}

              {speech.error && (
                <div className="mt-3 rounded-xl border border-danger/30 bg-red-500/10 px-3 py-2 text-xs text-danger">
                  {speech.error}
                </div>
              )}

              {speech.isListening && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft/30 px-3 py-2 text-xs text-ink">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-danger" />
                  <span>
                    Слушаю речь (ru-RU)...{" "}
                    {speech.interimTranscript && (
                      <em className="text-muted">{speech.interimTranscript}</em>
                    )}
                  </span>
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={
                    speech.isListening
                      ? "Говорите в микрофон — распознанный текст появится здесь..."
                      : "Введите ваш ответ... (Ctrl+Enter для отправки)"
                  }
                  className="min-h-[88px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant={speech.isListening ? "danger" : "outline"}
                      size="sm"
                      disabled={!speech.isSupported && !speech.isListening}
                      title={
                        speech.isSupported
                          ? "Голосовой ввод через браузер"
                          : "Браузер не поддерживает Web Speech API"
                      }
                      onClick={speech.toggle}
                    >
                      {speech.isListening ? (
                        <>
                          <MicOff className="h-4 w-4" />
                          <span>Остановить запись</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          <span>Голосовой ввод</span>
                        </>
                      )}
                    </Button>
                    {!isExam && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isLoadingHint}
                        onClick={handleToggleHint}
                      >
                        {isLoadingHint ? (
                          <Loader2 className="h-4 w-4 animate-spin text-warm" />
                        ) : (
                          <Lightbulb className="h-4 w-4 text-warm" />
                        )}
                        <span>
                          {hintText ? "Скрыть подсказку" : "Подсказка"}
                        </span>
                      </Button>
                    )}
                  </div>
                  <Button
                    type="button"
                    disabled={!draft.trim() || isSending}
                    onClick={handleSend}
                  >
                    {isSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span>{isSending ? "Отправка..." : "Отправить ответ"}</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Правая панель: критерии (скрыта в режиме экзамена) */}
          <Card>
            <CardHeader>
              <CardTitle>
                {isExam
                  ? "Режим экзамена активен"
                  : direction === "sales"
                    ? `Чек-лист методики ${methodology.name}`
                    : "Критерии оценки ответа"}
              </CardTitle>
              <CardDescription>
                {isExam
                  ? "Подсказки и чек-лист скрыты до завершения экзамена"
                  : "Ориентируйтесь на эти пункты при построении ответа"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isExam ? (
                <div className="rounded-xl border border-line bg-subtle/50 p-4 text-xs leading-relaxed text-muted">
                  После завершения таймера или нажатия «Завершить и оценить» AI
                  проанализирует весь диалог и выставит итоговый балл от 0 до
                  100.
                </div>
              ) : (
                <ul className="space-y-3">
                  {criteriaItems.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/40 p-3 text-xs leading-relaxed text-ink"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-accent-soft font-mono text-[11px] font-bold text-accent">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
