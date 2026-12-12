"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Compass,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { GeneratedLearningPlan, LearningPlanStep } from "@/lib/ai/types";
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

interface LearningPlanState extends GeneratedLearningPlan {
  updatedAt?: string;
}

export default function LearningPlanPage() {
  const router = useRouter();
  const [plan, setPlan] = React.useState<LearningPlanState | null>(null);
  const [completedCount, setCompletedCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [generating, setGenerating] = React.useState(false);
  const [startingStep, setStartingStep] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/learning-plan")
      .then((res) => (res.ok ? res.json() : { plan: null, completedCount: 0 }))
      .then(
        (data: { plan?: LearningPlanState | null; completedCount?: number }) => {
          setPlan(data.plan ?? null);
          setCompletedCount(data.completedCount ?? 0);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const res = await fetch("/api/learning-plan", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не удалось сформировать план обучения");
        return;
      }
      setPlan(data.plan as LearningPlanState);
      setCompletedCount(data.completedCount ?? completedCount);
    } catch {
      setError("Ошибка сети при генерации плана обучения");
    } finally {
      setGenerating(false);
    }
  };

  const handleStartStep = async (step: LearningPlanStep) => {
    setError(null);
    setStartingStep(step.step);
    try {
      const id = await startTrainingSession({
        direction: step.direction,
        format: step.format,
        methodology:
          step.direction === "SALES" ? (step.methodology ?? "PAS") : null,
        sphere: step.direction === "SALES" ? "B2B SaaS" : null,
        specialization:
          step.direction === "INTERVIEW" ? "Frontend (React / Next.js)" : null,
        difficulty: "intermediate",
        customScenario: {
          context: `Этап персонального плана обучения: «${step.title}». Задача: ${step.description}`,
        },
      });
      router.push(`/trainer/session/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить этап плана"
      );
      setStartingStep(null);
    }
  };

  const doneSteps =
    plan?.roadmapSteps.filter((s) => s.status === "done").length ?? 0;
  const totalSteps = plan?.roadmapSteps.length ?? 0;
  const progressPercent =
    totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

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
              {plan?.summary ??
                `Завершено тренировок: ${completedCount}. Нажмите кнопку, чтобы AI составил персональный план.`}
            </CardDescription>
          </div>
          <Button onClick={handleGenerate} disabled={generating}>
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>
              {generating
                ? "AI формирует план..."
                : plan
                  ? "Обновить план с AI"
                  : "Сформировать план с AI"}
            </span>
          </Button>
        </CardHeader>
        {plan && (
          <CardContent>
            <div className="mb-2 flex items-center justify-between text-xs text-muted">
              <span>Общий прогресс плана</span>
              <span className="font-mono font-semibold text-ink">
                {doneSteps} / {totalSteps} этапов
              </span>
            </div>
            <Progress value={progressPercent} />
          </CardContent>
        )}
      </Card>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-red-500/10 p-4 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          <span>Загрузка персонального плана...</span>
        </div>
      ) : !plan ? (
        <Card className="p-8 text-center">
          <h2 className="text-base font-semibold text-ink">
            Персональный план ещё не сформирован
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            AI проанализирует ваши завершённые тренировки (или составит
            стартовый маршрут) и предложит конкретные шаги с целевым баллом.
          </p>
        </Card>
      ) : (
        <>
          {plan.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Ключевые рекомендации AI</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-ink">
                  {plan.recommendations.map((rec) => (
                    <li key={rec} className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-4">
            {plan.roadmapSteps.map((item) => (
              <Card
                key={item.step}
                className={
                  item.status === "current"
                    ? "border-accent/50 bg-accent-soft/15"
                    : ""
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
                        <Badge
                          variant={
                            item.direction === "SALES" ? "accent" : "warm"
                          }
                        >
                          {item.direction === "SALES"
                            ? `Продажи${item.methodology ? ` · ${item.methodology}` : ""}`
                            : "Собеседование"}
                        </Badge>
                        {item.status === "current" && (
                          <Badge variant="accent">Текущий фокус</Badge>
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
                    </div>
                    <Button
                      variant={
                        item.status === "current" ? "primary" : "outline"
                      }
                      size="sm"
                      disabled={startingStep !== null}
                      onClick={() => handleStartStep(item)}
                    >
                      {startingStep === item.step ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>
                        {startingStep === item.step ? "Запуск..." : "Начать этап"}
                      </span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
