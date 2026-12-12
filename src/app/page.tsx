"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Award,
  Briefcase,
  Flame,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Target,
  Timer,
  TrendingUp,
} from "lucide-react";
import { startTrainingSession } from "@/lib/start-session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  ProgressChart,
  type ProgressPoint,
} from "@/components/dashboard/progress-chart";

interface WeakTopicItem {
  id: string;
  topic: string;
  area: string;
  score: number;
  direction: "SALES" | "INTERVIEW";
  format: string;
  methodology: string | null;
  sphere: string | null;
  specialization: string | null;
}

interface AnalyticsResponse {
  averageScore: number | null;
  totalSessions: number;
  completedSessions: number;
  salesCount: number;
  interviewCount: number;
  currentLevel: string;
  streakDays: number;
  chartData: ProgressPoint[];
  weakTopics: WeakTopicItem[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = React.useState<AnalyticsResponse | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [retryError, setRetryError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/analytics")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AnalyticsResponse | null) => {
        if (data) setAnalytics(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleRetryWeakTopic = async (item: WeakTopicItem) => {
    setRetryError(null);
    setRetryingId(item.id);
    try {
      const sessionId = await startTrainingSession({
        direction: item.direction,
        format: item.format,
        methodology: item.methodology,
        sphere: item.sphere,
        specialization: item.specialization,
        difficulty: analytics?.currentLevel ?? "intermediate",
        customScenario: {
          context: `Работа над ошибками по слабой теме: «${item.topic}». Удели особое внимание пробелам из прошлой сессии.`,
        },
      });
      router.push(`/trainer/session/${sessionId}`);
    } catch (err) {
      setRetryError(
        err instanceof Error ? err.message : "Не удалось запустить повторение"
      );
      setRetryingId(null);
    }
  };

  const kpiItems = [
    {
      label: "Средний балл",
      value:
        analytics?.averageScore !== null &&
        analytics?.averageScore !== undefined
          ? `${analytics.averageScore} / 100`
          : "— / 100",
      delta:
        analytics && analytics.completedSessions > 0
          ? `На основе ${analytics.completedSessions} оценённых сессий`
          : "Завершите первую тренировку",
      icon: Award,
    },
    {
      label: "Пройдено сессий",
      value: String(analytics?.totalSessions ?? 0),
      delta: `${analytics?.salesCount ?? 0} продажи · ${analytics?.interviewCount ?? 0} интервью`,
      icon: Target,
    },
    {
      label: "Адаптивный уровень",
      value: (analytics?.currentLevel ?? "middle").toUpperCase(),
      delta: "Автокоррекция по среднему баллу",
      icon: TrendingUp,
    },
    {
      label: "Серия тренировок",
      value: `${analytics?.streakDays ?? 0} дн.`,
      delta:
        analytics && analytics.streakDays > 0
          ? "Регулярная практика активна"
          : "Начните серию сегодня",
      icon: Flame,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI карточки */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiItems.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted">
                  {item.label}
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 font-mono text-2xl font-bold tracking-tight text-ink">
                {loading ? "..." : item.value}
              </div>
              <div className="mt-1 text-xs text-muted">{item.delta}</div>
            </Card>
          );
        })}
      </section>

      {/* Быстрый старт направлений */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="flex flex-col justify-between p-5 transition-colors hover:border-accent/50">
          <div>
            <div className="flex items-center justify-between">
              <Badge variant="accent">12 методик</Badge>
              <MessageSquareText className="h-5 w-5 text-accent" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">
              Тренажёр продаж и маркетинга
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              PAS, AIDA, BAB, 4P, 4U, FAB, ACCA, PASTOR, QUEST, SLAP, STAR, HSO.
              Симуляции клиентов, возражения и продающие тексты.
            </p>
          </div>
          <div className="mt-5">
            <Link href="/trainer/sales">
              <Button className="w-full justify-between">
                <span>Настроить тренировку</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5 transition-colors hover:border-accent/50">
          <div>
            <div className="flex items-center justify-between">
              <Badge variant="warm">5 форматов</Badge>
              <Briefcase className="h-5 w-5 text-warm" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">
              Подготовка к собеседованиям
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Свободный ответ, тесты, живая симуляция с уточнениями, кейсы,
              поиск ошибок и подготовка по описанию вакансии.
            </p>
          </div>
          <div className="mt-5">
            <Link href="/trainer/interview">
              <Button variant="outline" className="w-full justify-between">
                <span>Выбрать формат интервью</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-5 transition-colors hover:border-accent/50">
          <div>
            <div className="flex items-center justify-between">
              <Badge variant="danger">Без подсказок</Badge>
              <Timer className="h-5 w-5 text-danger" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-ink">
              Режим экзамена
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Жёсткий таймер обратного отсчёта, скрытые чек-листы и финальная
              оценка по 100-балльной шкале с детальным разбором.
            </p>
          </div>
          <div className="mt-5">
            <Link href="/trainer/exam">
              <Button variant="secondary" className="w-full justify-between">
                <span>Перейти к экзамену</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Card>
      </section>

      {/* График + Слабые темы */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Динамика результатов (0–100)</CardTitle>
              <CardDescription>
                Реальная статистика завершённых тренировок из Neon БД
              </CardDescription>
            </div>
            <div className="hidden sm:flex items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-accent" />
                Продажи
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-warm" />
                Собеседования
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <ProgressChart data={analytics?.chartData ?? []} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Работа над ошибками</CardTitle>
            <CardDescription>
              Темы с баллом ниже 80 — нажмите «Повторить» для закрепления
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {retryError && (
              <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-500/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{retryError}</span>
              </div>
            )}

            {!loading && (!analytics || analytics.weakTopics.length === 0) ? (
              <div className="rounded-xl border border-dashed border-line bg-subtle/30 p-5 text-center text-xs text-muted">
                Слабые темы появятся автоматически после оценки тренировок с
                результатом ниже 80/100.
              </div>
            ) : (
              analytics?.weakTopics.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-line bg-subtle/40 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant="outline" className="mb-1.5 text-[11px]">
                        {item.area}
                      </Badge>
                      <div className="text-sm font-medium text-ink">
                        {item.topic}
                      </div>
                    </div>
                    <span className="font-mono text-sm font-semibold text-warm">
                      {item.score}%
                    </span>
                  </div>
                  <Progress
                    value={item.score}
                    className="mt-2.5"
                    indicatorClassName="bg-warm"
                  />
                  <div className="mt-3 flex justify-end">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2.5"
                      disabled={retryingId !== null}
                      onClick={() => handleRetryWeakTopic(item)}
                    >
                      {retryingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {retryingId === item.id ? "Запуск..." : "Повторить"}
                      </span>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
