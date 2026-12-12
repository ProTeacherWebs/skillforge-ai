"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Briefcase,
  FileText,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";
import {
  INTERVIEW_DIRECTIONS,
  INTERVIEW_FORMATS,
  INTERVIEW_LEVELS,
} from "@/lib/constants";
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
import { Select, Textarea } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";

export default function InterviewTrainerPage() {
  const router = useRouter();
  const [mode, setMode] = React.useState("params");
  const [directionId, setDirectionId] = React.useState<string>(
    INTERVIEW_DIRECTIONS[0].id
  );
  const [specialization, setSpecialization] = React.useState<string>(
    INTERVIEW_DIRECTIONS[0].specializations[0]
  );
  const [level, setLevel] = React.useState<string>("middle");
  const [formatId, setFormatId] = React.useState<string>("simulation");
  const [jobText, setJobText] = React.useState("");
  const [isStarting, setIsStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const activeDirection =
    INTERVIEW_DIRECTIONS.find((d) => d.id === directionId) ??
    INTERVIEW_DIRECTIONS[0];

  const handleDirectionChange = (newId: string) => {
    setDirectionId(newId);
    const found = INTERVIEW_DIRECTIONS.find((d) => d.id === newId);
    if (found) {
      setSpecialization(found.specializations[0]);
    }
  };

  const activeFormat =
    INTERVIEW_FORMATS.find((f) => f.id === formatId) ?? INTERVIEW_FORMATS[0];

  const handleStart = async () => {
    setError(null);
    if (mode === "vacancy" && jobText.trim().length < 20) {
      setError("Вставьте описание вакансии (минимум 20 символов).");
      return;
    }

    setIsStarting(true);
    try {
      const sessionId = await startTrainingSession({
        direction: "INTERVIEW",
        format: formatId,
        specialization:
          mode === "vacancy" ? "По описанию вакансии" : specialization,
        difficulty: level,
        customScenario:
          mode === "vacancy"
            ? { jobDescription: jobText.trim() }
            : null,
      });

      router.push(`/trainer/session/${sessionId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось начать собеседование"
      );
      setIsStarting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <div className="space-y-6 xl:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={mode}
            onChange={(val) => {
              setMode(val);
              setError(null);
            }}
            options={[
              { id: "params", label: "По параметрам" },
              { id: "vacancy", label: "По описанию вакансии" },
            ]}
          />
          <Badge variant="warm">5 форматов интервью</Badge>
        </div>

        {mode === "params" ? (
          <Card>
            <CardHeader>
              <CardTitle>1. Направление, специализация и грейд</CardTitle>
              <CardDescription>
                AI подберёт вопросы под реальные требования вашего уровня
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">
                  Направление
                </label>
                <Select
                  value={directionId}
                  onChange={(e) => handleDirectionChange(e.target.value)}
                >
                  {INTERVIEW_DIRECTIONS.map((dir) => (
                    <option key={dir.id} value={dir.id}>
                      {dir.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">
                  Специализация
                </label>
                <Select
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                >
                  {activeDirection.specializations.map((spec) => (
                    <option key={spec} value={spec}>
                      {spec}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Уровень</label>
                <Select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  {INTERVIEW_LEVELS.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.name}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                <CardTitle>Вставьте описание вакансии</CardTitle>
              </div>
              <CardDescription>
                AI выделит стек, ключевые требования и сформирует индивидуальное
                собеседование под эту позицию
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                className="min-h-[160px]"
                placeholder="Вставьте текст вакансии: обязанности, стек технологий, ожидаемый опыт..."
                value={jobText}
                onChange={(e) => setJobText(e.target.value)}
              />
              <div className="rounded-xl border border-line bg-subtle/50 p-3.5 text-xs text-muted">
                {jobText.trim().length >= 20 ? (
                  <div className="space-y-1 text-ink">
                    <div className="font-semibold text-accent">
                      Предпросмотр анализа вакансии:
                    </div>
                    <p>
                      Получен текст ({jobText.trim().length} симв.). AI
                      проанализирует требования и сгенерирует вопросы под эту
                      вакансию.
                    </p>
                  </div>
                ) : (
                  <span>
                    Совет: чем подробнее указаны стек и задачи в вакансии, тем
                    точнее AI составит уточняющие вопросы.
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>2. Формат проведения собеседования</CardTitle>
            <CardDescription>
              Выберите тип заданий для текущей тренировки
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                  <div className="mt-1 text-xs leading-relaxed text-muted">
                    {fmt.description}
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Сводка запуска */}
      <div>
        <Card className="sticky top-24 border-accent/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="accent">Интервьюер AI</Badge>
              <Briefcase className="h-4 w-4 text-accent" />
            </div>
            <CardTitle className="mt-2">{activeFormat.name}</CardTitle>
            <CardDescription>{activeFormat.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-line bg-subtle/50 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted">Профиль:</span>
                <span className="font-medium text-ink">
                  {mode === "vacancy" ? "По вакансии" : specialization}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Уровень:</span>
                <span className="font-mono font-semibold uppercase text-ink">
                  {level}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Рекомендации формата</span>
              </div>
              <ul className="space-y-1.5">
                {activeFormat.tips.map((tip) => (
                  <li key={tip} className="text-xs leading-relaxed text-muted">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-500/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button
              size="lg"
              className="w-full"
              disabled={isStarting}
              onClick={handleStart}
            >
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>AI готовит интервью...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Начать собеседование</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
