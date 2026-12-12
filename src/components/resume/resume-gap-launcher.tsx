"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Play,
  Send,
  Sparkles,
} from "lucide-react";
import { INTERVIEW_FORMATS } from "@/lib/constants";
import { startTrainingSession } from "@/lib/start-session";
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
import { Progress } from "@/components/ui/progress";

interface ResumeGapLauncherProps {
  jobTitle: string;
  matchPercentage: number;
  missingSkills: string[];
  jobDescription: string;
  telegramUrl: string | null;
}

export function ResumeGapLauncher({
  jobTitle,
  matchPercentage,
  missingSkills,
  jobDescription,
  telegramUrl,
}: ResumeGapLauncherProps) {
  const router = useRouter();
  const [selectedSkills, setSelectedSkills] =
    React.useState<string[]>(missingSkills);
  const [formatId, setFormatId] = React.useState<string>("simulation");
  const [showDescription, setShowDescription] = React.useState(false);
  const [isStarting, setIsStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleStart = async () => {
    const activeSkills =
      selectedSkills.length > 0 ? selectedSkills : missingSkills;
    setError(null);
    setIsStarting(true);

    try {
      const sessionId = await startTrainingSession({
        direction: "INTERVIEW",
        format: formatId,
        specialization: jobTitle,
        difficulty: "middle",
        customScenario: {
          title: `Подготовка по пробелам: ${jobTitle}`,
          productOrRole: jobTitle,
          targetAudience: activeSkills.join(", "),
          jobDescription,
          context: `Кандидат совпал с вакансией на ${matchPercentage}%. Недостающие навыки для приоритетной отработки: ${activeSkills.join(
            ", "
          )}. Сфокусируй вопросы и практические задачи именно на этих пробелах.`,
        },
      });
      router.push(`/trainer/session/${sessionId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить тренировку"
      );
      setIsStarting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card className="border-accent/30">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="accent" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Персональный тренажёр из конструктора резюме</span>
            </Badge>
            <div className="flex items-center gap-2 text-xs text-muted">
              <Briefcase className="h-3.5 w-3.5 text-accent" />
              <span>Совпадение с вакансией</span>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-xl">{jobTitle}</CardTitle>
              <CardDescription className="mt-1">
                Выберите недостающие навыки и формат, чтобы сразу закрыть
                пробелы перед собеседованием
              </CardDescription>
            </div>
            <div className="font-mono text-2xl font-bold text-accent">
              {matchPercentage}%
            </div>
          </div>
          <Progress value={matchPercentage} className="mt-3" />
        </CardHeader>

        <CardContent className="space-y-5">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Недостающие навыки (нажмите для выбора)
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedSkills(
                    selectedSkills.length === missingSkills.length
                      ? []
                      : missingSkills
                  )
                }
                className="text-xs font-medium text-accent hover:underline cursor-pointer"
              >
                {selectedSkills.length === missingSkills.length
                  ? "Снять все"
                  : "Выбрать все"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {missingSkills.map((skill) => {
                const active = selectedSkills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-line bg-surface text-muted hover:text-ink"
                    )}
                  >
                    {active && <Check className="h-3 w-3" />}
                    <span>{skill}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-subtle/40 p-3.5">
            <button
              type="button"
              onClick={() => setShowDescription((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-ink cursor-pointer"
            >
              <span>Описание вакансии</span>
              {showDescription ? (
                <ChevronUp className="h-4 w-4 text-muted" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted" />
              )}
            </button>
            {showDescription && (
              <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-muted">
                {jobDescription}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Формат отработки пробелов</CardTitle>
          <CardDescription>
            AI проверит выбранные навыки и задаст уточняющие вопросы
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INTERVIEW_FORMATS.map((fmt) => {
              const selected = fmt.id === formatId;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setFormatId(fmt.id)}
                  className={cn(
                    "rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                    selected
                      ? "border-accent bg-accent-soft/60 ring-1 ring-accent"
                      : "border-line bg-surface hover:bg-subtle/70"
                  )}
                >
                  <div className="text-sm font-semibold text-ink">
                    {fmt.name}
                  </div>
                  <div className="mt-1 text-xs text-muted">
                    {fmt.description}
                  </div>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-500/10 p-3 text-xs text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {telegramUrl ? (
              <a href={telegramUrl} target="_blank" rel="noreferrer">
                <Button type="button" variant="outline">
                  <Send className="h-4 w-4 text-accent" />
                  <span>Тренироваться в Telegram-боте</span>
                </Button>
              </a>
            ) : (
              <span className="text-xs text-muted">
                Готово к старту в веб-тренажёре
              </span>
            )}

            <Button size="lg" disabled={isStarting} onClick={handleStart}>
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI готовит задания...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Начать тренировку по пробелам</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
