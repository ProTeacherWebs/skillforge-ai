"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Play,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { DIFFICULTY_LEVELS, SALES_METHODOLOGIES } from "@/lib/constants";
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
import { Select } from "@/components/ui/input";

const TIME_OPTIONS = [
  { minutes: 10, label: "10 минут", desc: "Блиц-проверка навыков" },
  { minutes: 20, label: "20 минут", desc: "Стандартный экзамен" },
  { minutes: 30, label: "30 минут", desc: "Углублённая аттестация" },
];

export default function ExamPage() {
  const router = useRouter();
  const [direction, setDirection] = React.useState<"sales" | "interview">(
    "sales"
  );
  const [difficulty, setDifficulty] = React.useState("advanced");
  const [minutes, setMinutes] = React.useState(20);
  const [isStarting, setIsStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleStartExam = async () => {
    setError(null);
    setIsStarting(true);

    try {
      const randomMethodology =
        SALES_METHODOLOGIES[
          Math.floor(Math.random() * SALES_METHODOLOGIES.length)
        ].id;

      const sessionId = await startTrainingSession({
        direction: direction === "sales" ? "SALES" : "INTERVIEW",
        format: direction === "sales" ? "objections" : "simulation",
        methodology: direction === "sales" ? randomMethodology : null,
        sphere: direction === "sales" ? "B2B SaaS" : null,
        specialization:
          direction === "interview" ? "Fullstack / Системный разбор" : null,
        clientPersona: direction === "sales" ? "skeptical" : null,
        difficulty,
        isExamMode: true,
        timeLimitSec: minutes * 60,
      });

      router.push(`/trainer/session/${sessionId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить экзамен"
      );
      setIsStarting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardContent className="flex items-start gap-3.5 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warm" />
          <div className="space-y-1 text-sm">
            <div className="font-semibold text-ink">
              Условия экзаменационного режима
            </div>
            <p className="text-muted">
              Подсказки AI и чек-лист этапов методики полностью скрыты во время
              сессии. По истечении таймера сессия завершится автоматически с
              выставлением оценки по 100-балльной шкале.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Параметры экзамена</CardTitle>
            <Badge variant="danger" className="gap-1">
              <Timer className="h-3 w-3" />
              Таймер обязателен
            </Badge>
          </div>
          <CardDescription>
            Настройте направление, уровень сложности и лимит времени
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDirection("sales")}
              className={cn(
                "rounded-xl border p-4 text-left transition-all cursor-pointer",
                direction === "sales"
                  ? "border-accent bg-accent-soft/60 ring-1 ring-accent"
                  : "border-line bg-surface hover:bg-subtle/70"
              )}
            >
              <div className="text-sm font-semibold text-ink">
                Продажи и маркетинг
              </div>
              <div className="mt-1 text-xs text-muted">
                Случайная методика из 12 и скептичный клиент со сложным
                возражением
              </div>
            </button>
            <button
              type="button"
              onClick={() => setDirection("interview")}
              className={cn(
                "rounded-xl border p-4 text-left transition-all cursor-pointer",
                direction === "interview"
                  ? "border-accent bg-accent-soft/60 ring-1 ring-accent"
                  : "border-line bg-surface hover:bg-subtle/70"
              )}
            >
              <div className="text-sm font-semibold text-ink">
                Техническое / профильное интервью
              </div>
              <div className="mt-1 text-xs text-muted">
                Симуляция собеседования с жёсткими уточняющими вопросами
              </div>
            </button>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted">
              Лимит времени
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {TIME_OPTIONS.map((opt) => {
                const selected = opt.minutes === minutes;
                return (
                  <button
                    key={opt.minutes}
                    type="button"
                    onClick={() => setMinutes(opt.minutes)}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                      selected
                        ? "border-accent bg-accent-soft/60 ring-1 ring-accent"
                        : "border-line bg-surface hover:bg-subtle/70"
                    )}
                  >
                    <div className="font-mono text-sm font-bold text-ink">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              Уровень сложности
            </label>
            <Select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              {DIFFICULTY_LEVELS.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.name}
                </option>
              ))}
            </Select>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-red-500/10 p-3 text-xs text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 text-accent" />
              <span>Результат сохранится в истории и дашборде</span>
            </div>
            <Button size="lg" disabled={isStarting} onClick={handleStartExam}>
              {isStarting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Запуск экзамена...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Начать экзамен</span>
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
