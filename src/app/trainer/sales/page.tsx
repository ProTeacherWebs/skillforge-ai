"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  Sparkles,
  UserCog,
} from "lucide-react";
import {
  BUSINESS_SPHERES,
  CLIENT_PERSONAS,
  DIFFICULTY_LEVELS,
  SALES_FORMATS,
  SALES_METHODOLOGIES,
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
import { Input, Select, Textarea } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";

interface SavedScenario {
  id: string;
  direction: string;
  title: string;
  productOrRole: string;
  targetAudience: string;
  context: string;
}

export default function SalesTrainerPage() {
  const router = useRouter();
  const [methodologyId, setMethodologyId] = React.useState("PAS");
  const [formatId, setFormatId] = React.useState<string>("simulation");
  const [personaId, setPersonaId] = React.useState<string>("skeptical");
  const [sphere, setSphere] = React.useState<string>(BUSINESS_SPHERES[0]);
  const [difficulty, setDifficulty] = React.useState<string>("intermediate");
  const [scenarioMode, setScenarioMode] = React.useState<string>("standard");
  const [customProduct, setCustomProduct] = React.useState("");
  const [customAudience, setCustomAudience] = React.useState("");
  const [customContext, setCustomContext] = React.useState("");
  const [savedScenarios, setSavedScenarios] = React.useState<SavedScenario[]>(
    []
  );
  const [isStarting, setIsStarting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => (res.ok ? res.json() : { scenarios: [] }))
      .then((data: { scenarios?: SavedScenario[] }) => {
        const salesOnly = (data.scenarios ?? []).filter(
          (s) => s.direction === "SALES"
        );
        setSavedScenarios(salesOnly);
      })
      .catch(() => {});
  }, []);

  const activeMethodology =
    SALES_METHODOLOGIES.find((m) => m.id === methodologyId) ??
    SALES_METHODOLOGIES[0];

  const isDialogFormat = formatId === "simulation" || formatId === "objections";

  const applySavedScenario = (sc: SavedScenario) => {
    setCustomProduct(sc.productOrRole);
    setCustomAudience(sc.targetAudience);
    setCustomContext(sc.context);
  };

  const handleStart = async () => {
    setError(null);
    setIsStarting(true);

    try {
      const sessionId = await startTrainingSession({
        direction: "SALES",
        format: formatId,
        methodology: methodologyId,
        sphere,
        difficulty,
        clientPersona: isDialogFormat ? personaId : null,
        customScenario:
          scenarioMode === "custom"
            ? {
                productOrRole: customProduct.trim() || undefined,
                targetAudience: customAudience.trim() || undefined,
                context: customContext.trim() || undefined,
              }
            : null,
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
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Левая колонка: выбор методики и формата */}
      <div className="space-y-6 xl:col-span-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>1. Выберите методику продаж или копирайтинга</CardTitle>
                <CardDescription>
                  AI проверит соблюдение каждого этапа выбранной формулы
                </CardDescription>
              </div>
              <Badge variant="accent" className="font-mono">
                12 методик
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {SALES_METHODOLOGIES.map((item) => {
                const selected = item.id === methodologyId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMethodologyId(item.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                      selected
                        ? "border-accent bg-accent-soft/70 ring-1 ring-accent"
                        : "border-line bg-surface hover:bg-subtle/70"
                    )}
                  >
                    <span className="font-mono text-sm font-bold text-ink">
                      {item.name}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">
                      {item.fullName}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>2. Формат и характер клиента</CardTitle>
            <CardDescription>
              Настройте механику тренировки и поведение собеседника
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SALES_FORMATS.map((fmt) => {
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

            {isDialogFormat && (
              <div className="space-y-2.5 pt-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
                  <UserCog className="h-3.5 w-3.5 text-accent" />
                  <span>Характер клиента</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {CLIENT_PERSONAS.map((persona) => {
                    const selected = persona.id === personaId;
                    return (
                      <button
                        key={persona.id}
                        type="button"
                        onClick={() => setPersonaId(persona.id)}
                        className={cn(
                          "rounded-xl border p-3 text-left transition-all cursor-pointer",
                          selected
                            ? "border-accent bg-accent-soft/50"
                            : "border-line bg-surface hover:bg-subtle/60"
                        )}
                      >
                        <div className="text-sm font-medium text-ink">
                          {persona.name}
                        </div>
                        <div className="mt-0.5 text-xs text-muted">
                          {persona.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">
                  Сфера бизнеса
                </label>
                <Select
                  value={sphere}
                  onChange={(e) => setSphere(e.target.value)}
                >
                  {BUSINESS_SPHERES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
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
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>3. Сценарий тренировки</CardTitle>
              <CardDescription>
                Используйте AI-кейс или задайте свой продукт и целевую аудиторию
              </CardDescription>
            </div>
            <Tabs
              value={scenarioMode}
              onChange={setScenarioMode}
              options={[
                { id: "standard", label: "Стандартный кейс" },
                { id: "custom", label: "Свой сценарий" },
              ]}
            />
          </CardHeader>
          {scenarioMode === "custom" && (
            <CardContent className="space-y-4">
              {savedScenarios.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-muted">
                    Подставить из сохранённых сценариев:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {savedScenarios.map((sc) => (
                      <Button
                        key={sc.id}
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => applySavedScenario(sc)}
                      >
                        {sc.title}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">
                    Продукт или услуга
                  </label>
                  <Input
                    placeholder="Например: облачная CRM для стоматологий"
                    value={customProduct}
                    onChange={(e) => setCustomProduct(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">
                    Целевая аудитория
                  </label>
                  <Input
                    placeholder="Например: владельцы клиник на 3–10 кресел"
                    value={customAudience}
                    onChange={(e) => setCustomAudience(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">
                  Контекст и главная цель контакта
                </label>
                <Textarea
                  placeholder="Опишите вводные данные: этап воронки, средний чек, ключевые возражения..."
                  value={customContext}
                  onChange={(e) => setCustomContext(e.target.value)}
                />
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Правая колонка: шпаргалка по методике и старт */}
      <div className="space-y-6">
        <Card className="sticky top-24 border-accent/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="accent" className="font-mono text-xs">
                {activeMethodology.name}
              </Badge>
              <Sparkles className="h-4 w-4 text-accent" />
            </div>
            <CardTitle className="mt-2">{activeMethodology.fullName}</CardTitle>
            <CardDescription>{activeMethodology.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                Этапы оценки AI
              </div>
              <ul className="space-y-2">
                {activeMethodology.steps.map((step) => (
                  <li
                    key={step}
                    className="flex items-start gap-2 text-xs leading-relaxed text-ink"
                  >
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-line bg-subtle/50 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Где работает лучше всего
              </div>
              <p className="mt-1 text-xs text-ink">
                {activeMethodology.bestFor}
              </p>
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
                  <span>AI готовит задание...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Начать тренировку</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
