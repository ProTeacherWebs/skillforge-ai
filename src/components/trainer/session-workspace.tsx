"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Lightbulb,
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

interface ChatMessage {
  id: string;
  role: "ai" | "user";
  content: string;
  inputType?: "text" | "voice";
  timestamp: string;
}

export interface SessionWorkspaceProps {
  sessionId: string;
  direction: "sales" | "interview";
  methodologyId: string;
  formatId: string;
  personaId?: string;
  sphere?: string;
  spec?: string;
  isExam: boolean;
  examMinutes: number;
  initialView?: "chat" | "evaluation";
}

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SessionWorkspace({
  sessionId,
  direction,
  methodologyId,
  formatId,
  personaId,
  sphere,
  spec,
  isExam,
  examMinutes,
  initialView = "chat",
}: SessionWorkspaceProps) {
  const methodology =
    SALES_METHODOLOGIES.find((m) => m.id === methodologyId) ??
    SALES_METHODOLOGIES[0];
  const salesFormat = SALES_FORMATS.find((f) => f.id === formatId);
  const interviewFormat = INTERVIEW_FORMATS.find((f) => f.id === formatId);
  const persona = CLIENT_PERSONAS.find((p) => p.id === personaId);

  const initialPrompt =
    direction === "sales"
      ? `Контекст (${sphere ?? "B2B SaaS"}): Клиент${
          persona ? ` (${persona.name.toLowerCase()})` : ""
        } говорит: «Мы уже работаем с текущим подрядчиком, менять процессы сейчас слишком дорого и рискованно. Зачем нам вообще ваше решение?»\n\nСформулируйте ответ по методике ${methodology.name}.`
      : `Добрый день! Начинаем собеседование (${
          spec ?? "Frontend (React / Next.js)"
        }, формат: ${
          interviewFormat?.name ?? "Симуляция"
        }).\n\nВопрос 1: Расскажите, как вы диагностируете и устраняете падение производительности веб-приложения при росте нагрузки на API и клиентский рендеринг?`;

  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      id: "m-1",
      role: "ai",
      content: initialPrompt,
      timestamp: "Сейчас",
    },
  ]);
  const [draft, setDraft] = React.useState("");
  const [isRecording, setIsRecording] = React.useState(false);
  const [showHint, setShowHint] = React.useState(false);
  const [view, setView] = React.useState<"chat" | "evaluation">(initialView);
  const [secondsLeft, setSecondsLeft] = React.useState(examMinutes * 60);

  React.useEffect(() => {
    if (!isExam || view === "evaluation") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setView("evaluation");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isExam, view]);

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      inputType: isRecording ? "voice" : "text",
      timestamp: "Только что",
    };

    const followUp: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: "ai",
      content:
        direction === "sales"
          ? `Уточняющая реплика клиента: «Хорошо, но какие конкретно цифры и гарантии вы можете назвать на первый месяц внедрения? И кто будет обучать команду?»`
          : `Спасибо за ответ! Уточняющий вопрос: какие метрики вы зафиксируете в первую очередь и какой trade-off выберете, если бюджет на инфраструктуру ограничен?`,
      timestamp: "Только что",
    };

    setMessages((prev) => [...prev, userMsg, followUp]);
    setDraft("");
    setIsRecording(false);
  };

  const toggleVoice = () => {
    setIsRecording((prev) => !prev);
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

  return (
    <div className="space-y-5">
      {/* Верхняя панель сессии */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href={direction === "sales" ? "/trainer/sales" : "/trainer/interview"}>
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
                : `${spec ?? "Специализация"} · ${interviewFormat?.name ?? "Собеседование"}`}
            </span>
            {persona && <Badge variant="outline">Клиент: {persona.name}</Badge>}
            <span className="hidden font-mono text-xs text-muted sm:inline">
              #{sessionId}
            </span>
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
                onClick={() => setView("evaluation")}
              >
                <Award className="h-4 w-4" />
                <span>Завершить и оценить</span>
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

      {view === "evaluation" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Итоговая оценка сессии</CardTitle>
                  <CardDescription>
                    Объективный разбор по критериям и соблюдению структуры
                  </CardDescription>
                </div>
                <div className="flex items-baseline gap-1 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-2">
                  <span className="font-mono text-3xl font-bold text-accent">
                    82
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
                    <li>• Уверенное удержание контекста и вежливый тон</li>
                    <li>• Чёткая аргументация бизнес-ценности для собеседника</li>
                    <li>• Хороший переход к следующему шагу диалога</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-line bg-subtle/40 p-4">
                  <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-warm">
                    <XCircle className="h-4 w-4" />
                    <span>Зоны роста</span>
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-ink">
                    <li>
                      • Недостаточно усилена цена бездействия (этап Agitate /
                      риски)
                    </li>
                    <li>
                      • Стоит добавить 1–2 конкретные измеримые метрики или кейс
                    </li>
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
                  <Sparkles className="h-4 w-4" />
                  <span>Улучшенный эталонный вариант ответа</span>
                </div>
                <div className="rounded-2xl border border-accent/30 bg-accent-soft/35 p-4 text-sm leading-relaxed text-ink">
                  {direction === "sales"
                    ? "«Понимаю осторожность при смене подрядчика — перенос процессов всегда кажется риском. Однако за каждый месяц работы со старым подходом команда теряет около 18 часов на ручную сверку и упускает горячие лиды в первые 15 минут. Мы берём миграцию на себя за 3 дня без остановки текущих сделок: на примере похожего B2B-клиента окупаемость наступила за 5 недель. Давайте проведём 15-минутный аудит на вашем тестовом кейсе?»"
                    : "«Чтобы системно устранить деградацию, я разделю диагностику на три слоя: профилирование клиентского бандла и Core Web Vitals, трассировка медленных SQL-запросов (EXPLAIN ANALYZE) и проверка кэш-промахов. В первую очередь фиксирую p95 latency и ошибку 5xx, а при ограниченном бюджете начинаю с оптимизации индексов и кэширования горячих ответов на уровне CDN/Redis.»"}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Детализация критериев</CardTitle>
              <CardDescription>Разбивка итоговых 82 баллов</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { label: "Соблюдение методики / структуры", value: 85 },
                { label: "Аргументация и конкретика", value: 78 },
                { label: "Работа с возражениями / уточнениями", value: 84 },
                { label: "Уверенность и фокус на цели", value: 81 },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-ink">{row.label}</span>
                    <span className="font-mono font-semibold text-accent">
                      {row.value}/100
                    </span>
                  </div>
                  <Progress value={row.value} />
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
                      <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-muted">
                        <span>{isUser ? "Ваш ответ" : "AI-тренажёр"}</span>
                        {msg.inputType === "voice" && (
                          <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                            Голос
                          </Badge>
                        )}
                        <span>• {msg.timestamp}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {showHint && !isExam && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-ink">
                  <span className="font-semibold text-warm">Подсказка AI: </span>
                  {direction === "sales"
                    ? `Сначала признайте правоту клиента, затем раскройте этап «${methodology.steps[0]}» и переходите к измеримой выгоде.`
                    : "Разбейте ответ на 3 уровня: диагностика, быстрые победы с минимальным бюджетом и долгосрочная архитектура."}
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={
                    isRecording
                      ? "Идёт запись речи... Говорите или введите текст вручную"
                      : "Введите ваш ответ... (Ctrl+Enter для отправки)"
                  }
                  className="min-h-[88px]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant={isRecording ? "danger" : "outline"}
                      size="sm"
                      onClick={toggleVoice}
                    >
                      {isRecording ? (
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
                        onClick={() => setShowHint((prev) => !prev)}
                      >
                        <Lightbulb className="h-4 w-4 text-warm" />
                        <span>{showHint ? "Скрыть подсказку" : "Подсказка"}</span>
                      </Button>
                    )}
                  </div>
                  <Button type="button" onClick={handleSend}>
                    <Send className="h-4 w-4" />
                    <span>Отправить ответ</span>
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
