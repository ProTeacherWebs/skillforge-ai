"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  Search,
  Sparkles,
} from "lucide-react";
import {
  INTERVIEW_KNOWLEDGE_BASE,
  SALES_KNOWLEDGE_BASE,
  type InterviewKnowledgeItem,
  type SalesKnowledgeItem,
} from "@/lib/knowledge-base";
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
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";

export default function KnowledgePage() {
  const router = useRouter();
  const [tab, setTab] = React.useState("sales");
  const [search, setSearch] = React.useState("");
  const [selectedSales, setSelectedSales] =
    React.useState<SalesKnowledgeItem | null>(null);
  const [selectedInterview, setSelectedInterview] =
    React.useState<InterviewKnowledgeItem | null>(null);
  const [startingKey, setStartingKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const query = search.trim().toLowerCase();

  const filteredSales = SALES_KNOWLEDGE_BASE.filter(
    (m) =>
      m.name.toLowerCase().includes(query) ||
      m.fullName.toLowerCase().includes(query) ||
      m.summary.toLowerCase().includes(query) ||
      m.bestFor.toLowerCase().includes(query) ||
      m.category.toLowerCase().includes(query)
  );

  const filteredInterview = INTERVIEW_KNOWLEDGE_BASE.filter(
    (f) =>
      f.name.toLowerCase().includes(query) ||
      f.description.toLowerCase().includes(query)
  );

  const handlePracticeSales = async (methodologyId: string) => {
    setError(null);
    setStartingKey(`sales-${methodologyId}`);
    try {
      const id = await startTrainingSession({
        direction: "SALES",
        format: "simulation",
        methodology: methodologyId,
        sphere: "B2B SaaS",
        difficulty: "intermediate",
        clientPersona: "skeptical",
      });
      router.push(`/trainer/session/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить тренировку"
      );
      setStartingKey(null);
    }
  };

  const handlePracticeInterview = async (formatId: string) => {
    setError(null);
    setStartingKey(`interview-${formatId}`);
    try {
      const id = await startTrainingSession({
        direction: "INTERVIEW",
        format: formatId,
        specialization: "Frontend (React / Next.js)",
        difficulty: "middle",
      });
      router.push(`/trainer/session/${id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить тренировку"
      );
      setStartingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            {
              id: "sales",
              label: "12 методик продаж",
              badge: SALES_KNOWLEDGE_BASE.length,
            },
            {
              id: "interview",
              label: "5 форматов собеседований",
              badge: INTERVIEW_KNOWLEDGE_BASE.length,
            },
          ]}
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder="Поиск методики или примера..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-red-500/10 p-4 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {tab === "sales" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredSales.map((m) => {
            const busy = startingKey === `sales-${m.id}`;
            return (
              <Card key={m.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="accent" className="font-mono text-xs">
                        {m.name}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {m.category}
                      </Badge>
                    </div>
                    <BookOpen className="h-4 w-4 text-muted" />
                  </div>
                  <CardTitle className="mt-2">{m.fullName}</CardTitle>
                  <CardDescription>{m.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Структура этапов
                    </div>
                    <ul className="space-y-1">
                      {m.steps.map((step) => (
                        <li
                          key={step}
                          className="flex items-start gap-2 text-xs text-ink"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-line bg-subtle/50 p-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Сильный пример
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-ink">
                      «{m.strongExample}»
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedSales(m)}
                    >
                      <span>Теория и разбор ошибок</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={startingKey !== null}
                      onClick={() => handlePracticeSales(m.id)}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                      <span>{busy ? "Запуск..." : "Отработать"}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredInterview.map((fmt) => {
            const busy = startingKey === `interview-${fmt.id}`;
            return (
              <Card key={fmt.id} className="flex flex-col justify-between">
                <CardHeader>
                  <Badge variant="warm" className="self-start">
                    Формат интервью
                  </Badge>
                  <CardTitle className="mt-2">{fmt.name}</CardTitle>
                  <CardDescription>{fmt.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-xl border border-line bg-subtle/50 p-3.5">
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Как отвечать на высокий балл
                    </div>
                    <ul className="space-y-1.5 text-xs text-ink">
                      {fmt.tips.map((tip) => (
                        <li key={tip}>• {tip}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedInterview(fmt)}
                    >
                      <span>Критерии и примеры</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={startingKey !== null}
                      onClick={() => handlePracticeInterview(fmt.id)}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" />
                      )}
                      <span>{busy ? "Запуск..." : "Тренировать"}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Модалка подробного разбора методики продаж */}
      <Modal
        open={Boolean(selectedSales)}
        onClose={() => setSelectedSales(null)}
        title={
          selectedSales
            ? `${selectedSales.name} — ${selectedSales.fullName}`
            : ""
        }
        description={selectedSales?.bestFor}
        className="max-w-2xl max-h-[85vh] overflow-y-auto"
      >
        {selectedSales && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-line bg-subtle/40 p-3.5 leading-relaxed text-ink">
              {selectedSales.theory}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-warm">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Частые ошибки</span>
              </div>
              <ul className="space-y-1 text-xs text-muted">
                {selectedSales.commonMistakes.map((err) => (
                  <li key={err}>• {err}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-danger/30 bg-red-500/5 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-danger">
                  Слабый вариант
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  «{selectedSales.weakExample}»
                </p>
              </div>
              <div className="rounded-xl border border-accent/30 bg-accent-soft/30 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-accent">
                  Сильный вариант
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  «{selectedSales.strongExample}»
                </p>
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Чек-лист проверки AI</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ink">
                {selectedSales.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setSelectedSales(null)}>
                Закрыть
              </Button>
              <Button
                disabled={startingKey !== null}
                onClick={() => handlePracticeSales(selectedSales.id)}
              >
                <span>Отработать методику</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Модалка подробного разбора формата собеседования */}
      <Modal
        open={Boolean(selectedInterview)}
        onClose={() => setSelectedInterview(null)}
        title={selectedInterview?.name ?? ""}
        description={selectedInterview?.description}
        className="max-w-2xl max-h-[85vh] overflow-y-auto"
      >
        {selectedInterview && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-line bg-subtle/40 p-3.5 leading-relaxed text-ink">
              <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-accent">
                Как оценивает AI
              </div>
              {selectedInterview.howAiEvaluates}
            </div>

            <div>
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-warm">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>Частые ошибки кандидатов</span>
              </div>
              <ul className="space-y-1 text-xs text-muted">
                {selectedInterview.commonMistakes.map((err) => (
                  <li key={err}>• {err}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-danger/30 bg-red-500/5 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-danger">
                  Слабый ответ
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  «{selectedInterview.weakExample}»
                </p>
              </div>
              <div className="rounded-xl border border-accent/30 bg-accent-soft/30 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-accent">
                  Сильный ответ
                </div>
                <p className="text-xs leading-relaxed text-ink">
                  «{selectedInterview.strongExample}»
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => setSelectedInterview(null)}
              >
                Закрыть
              </Button>
              <Button
                disabled={startingKey !== null}
                onClick={() => handlePracticeInterview(selectedInterview.id)}
              >
                <span>Запустить тренировку</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
