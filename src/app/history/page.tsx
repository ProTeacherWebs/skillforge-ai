"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Filter, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";

interface SessionRow {
  id: string;
  direction: "SALES" | "INTERVIEW";
  format: string;
  methodology: string | null;
  sphere: string | null;
  specialization: string | null;
  difficulty: string;
  clientPersona: string | null;
  isExamMode: boolean;
  status: "ACTIVE" | "COMPLETED";
  score: number | null;
  createdAt: string;
}

export default function HistoryPage() {
  const [filter, setFilter] = React.useState("all");
  const [sessions, setSessions] = React.useState<SessionRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/sessions")
      .then((res) => (res.ok ? res.json() : { sessions: [] }))
      .then((data: { sessions?: SessionRow[] }) => {
        setSessions(data.sessions ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = sessions.filter((item) =>
    filter === "all" ? true : item.direction === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "Все сессии", badge: sessions.length },
            { id: "SALES", label: "Продажи и маркетинг" },
            { id: "INTERVIEW", label: "Собеседования" },
          ]}
        />
        <div className="flex items-center gap-2 text-xs text-muted">
          <Filter className="h-3.5 w-3.5" />
          <span>Сортировка: сначала недавние</span>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          <span>Загрузка истории тренировок...</span>
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <h2 className="text-base font-semibold text-ink">
            История тренировок пока пуста
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Выберите направление и проведите первую AI-тренировку — результаты и
            подробный разбор сохранятся здесь.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/trainer/sales">
              <Button>Тренажёр продаж</Button>
            </Link>
            <Link href="/trainer/interview">
              <Button variant="outline">Подготовка к собеседованиям</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const title =
              item.direction === "SALES"
                ? `Продажи · методика ${item.methodology ?? "PAS"}`
                : `Собеседование · ${item.specialization ?? "Общий профиль"}`;

            const metaParts = [
              item.sphere,
              item.clientPersona ? `Клиент: ${item.clientPersona}` : null,
              `Сложность: ${item.difficulty}`,
              item.isExamMode ? "Экзамен" : null,
            ].filter(Boolean);

            const dateStr = new Date(item.createdAt).toLocaleString("ru-RU", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });

            const href =
              item.status === "COMPLETED"
                ? `/trainer/session/${item.id}?view=evaluation`
                : `/trainer/session/${item.id}`;

            return (
              <Card
                key={item.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={item.direction === "SALES" ? "accent" : "warm"}
                    >
                      {item.direction === "SALES" ? "Продажи" : "Собеседование"}
                    </Badge>
                    <Badge variant="outline">{item.format}</Badge>
                    <Badge
                      variant={
                        item.status === "COMPLETED" ? "success" : "default"
                      }
                    >
                      {item.status === "COMPLETED" ? "Завершена" : "Активна"}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs text-muted">
                      <Calendar className="h-3 w-3" />
                      {dateStr}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-ink">{title}</h2>
                  <p className="text-xs text-muted">{metaParts.join(" · ")}</p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <div className="text-[11px] uppercase tracking-wider text-muted">
                      Итог
                    </div>
                    <div
                      className={`font-mono text-xl font-bold ${
                        item.score === null
                          ? "text-muted"
                          : item.score >= 80
                            ? "text-success"
                            : item.score >= 70
                              ? "text-accent"
                              : "text-warm"
                      }`}
                    >
                      {item.score !== null ? `${item.score}/100` : "В процессе"}
                    </div>
                  </div>
                  <Link href={href}>
                    <Button variant="outline" size="sm">
                      <span>
                        {item.status === "COMPLETED" ? "Разбор" : "Продолжить"}
                      </span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
