import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Compass, Sparkles } from "lucide-react";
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

const ROADMAP_STEPS = [
  {
    step: 1,
    title: "Закрепление формулы FAB в возражении «Дорого»",
    description:
      "Перевод технических свойств продукта в экономию времени и денег для B2B-клиента.",
    status: "done" as const,
    targetScore: 80,
    currentScore: 84,
    href: "/trainer/sales",
  },
  {
    step: 2,
    title: "Сторителлинг и трансформация в PASTOR",
    description:
      "Практика этапа Story + Transformation на длинных продающих письмах для EdTech.",
    status: "current" as const,
    targetScore: 80,
    currentScore: 64,
    href: "/trainer/session/plan-pastor?direction=sales&methodology=PASTOR&format=copywriting",
  },
  {
    step: 3,
    title: "Поиск ошибок в архитектуре и кэшировании",
    description:
      "Отработка формата bug-fix на реальных сценариях деградации API под нагрузкой.",
    status: "pending" as const,
    targetScore: 75,
    currentScore: 61,
    href: "/trainer/session/plan-bugfix?direction=interview&format=bug_fix",
  },
  {
    step: 4,
    title: "Контрольный экзамен (20 минут без подсказок)",
    description:
      "Проверка устойчивости навыков в условиях жёсткого таймера.",
    status: "pending" as const,
    targetScore: 85,
    currentScore: 0,
    href: "/trainer/exam",
  },
];

export default function LearningPlanPage() {
  return (
    <div className="space-y-6">
      <Card className="border-accent/30">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-accent" />
              <CardTitle>Индивидуальный трек развития (AI-план)</CardTitle>
            </div>
            <CardDescription>
              Сформирован на основе последних 24 тренировок и выявленных пробелов
            </CardDescription>
          </div>
          <Badge variant="accent" className="gap-1.5 self-start sm:self-auto">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Адаптация активна</span>
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Общий прогресс плана</span>
            <span className="font-mono font-semibold text-ink">1 / 4 этапов</span>
          </div>
          <Progress value={32} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4">
        {ROADMAP_STEPS.map((item) => (
          <Card
            key={item.step}
            className={
              item.status === "current" ? "border-accent/50 bg-accent-soft/15" : ""
            }
          >
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 shrink-0">
                  {item.status === "done" ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : item.status === "current" ? (
                    <Sparkles className="h-5 w-5 text-accent" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted">
                      Этап {item.step}
                    </span>
                    {item.status === "current" && (
                      <Badge variant="accent">Текущий фокус</Badge>
                    )}
                    {item.status === "done" && (
                      <Badge variant="success">Выполнено</Badge>
                    )}
                  </div>
                  <h2 className="text-base font-semibold text-ink">
                    {item.title}
                  </h2>
                  <p className="text-sm text-muted">{item.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                <div className="text-right text-xs">
                  <div className="text-muted">Цель: {item.targetScore}%</div>
                  <div className="font-mono font-semibold text-ink">
                    Сейчас: {item.currentScore}%
                  </div>
                </div>
                <Link href={item.href}>
                  <Button
                    variant={item.status === "current" ? "primary" : "outline"}
                    size="sm"
                  >
                    <span>Перейти</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
