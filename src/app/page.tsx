import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Flame,
  MessageSquareText,
  RotateCcw,
  Target,
  Timer,
  TrendingUp,
} from "lucide-react";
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
import { ProgressChart } from "@/components/dashboard/progress-chart";

const KPI_ITEMS = [
  {
    label: "Средний балл",
    value: "84 / 100",
    delta: "+7 за неделю",
    icon: Award,
  },
  {
    label: "Пройдено сессий",
    value: "24",
    delta: "14 продажи · 10 интервью",
    icon: Target,
  },
  {
    label: "Адаптивный уровень",
    value: "Middle+",
    delta: "Автоповышение активно",
    icon: TrendingUp,
  },
  {
    label: "Серия тренировок",
    value: "6 дней",
    delta: "Рекорд: 11 дней",
    icon: Flame,
  },
];

const WEAK_TOPICS = [
  {
    id: "objection-price",
    topic: "Отработка возражения «Дорого» по методике FAB",
    area: "Продажи",
    score: 58,
    href: "/trainer/session/retry-fab?direction=sales&methodology=FAB&format=objections",
  },
  {
    id: "pastor-story",
    topic: "Этап трансформации в методике PASTOR",
    area: "Копирайтинг",
    score: 64,
    href: "/trainer/session/retry-pastor?direction=sales&methodology=PASTOR&format=copywriting",
  },
  {
    id: "system-design-cache",
    topic: "Поиск ошибок в стратегии кэширования и БД",
    area: "Собеседования",
    score: 61,
    href: "/trainer/session/retry-bugfix?direction=interview&format=bug_fix",
  },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* KPI карточки */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_ITEMS.map((item) => {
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
                {item.value}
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
                Прогресс по обоим направлениям за последние 7 дней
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
            <ProgressChart />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Работа над ошибками</CardTitle>
            <CardDescription>
              Темы с наименьшим баллом — рекомендуем повторить
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {WEAK_TOPICS.map((item) => (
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
                  <Link href={item.href}>
                    <Button size="sm" variant="ghost" className="h-7 px-2.5">
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Повторить</span>
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
