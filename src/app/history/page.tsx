"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";

interface HistoryItem {
  id: string;
  direction: "sales" | "interview";
  title: string;
  formatLabel: string;
  meta: string;
  score: number;
  date: string;
  href: string;
}

const MOCK_HISTORY: HistoryItem[] = [
  {
    id: "sess-104",
    direction: "sales",
    title: "Отработка возражений по методике PAS",
    formatLabel: "Отработка возражений",
    meta: "B2B SaaS · Скептичный клиент",
    score: 88,
    date: "Сегодня, 14:20",
    href: "/trainer/session/sess-104?direction=sales&methodology=PAS&format=objections&view=evaluation",
  },
  {
    id: "sess-103",
    direction: "interview",
    title: "Frontend (React / Next.js) — Middle",
    formatLabel: "Симуляция собеседования",
    meta: "Разработка ПО · Уточняющие вопросы",
    score: 81,
    date: "Вчера, 19:05",
    href: "/trainer/session/sess-103?direction=interview&format=simulation&view=evaluation",
  },
  {
    id: "sess-102",
    direction: "sales",
    title: "Продающий лендинг по формуле PASTOR",
    formatLabel: "Продающий текст",
    meta: "EdTech · Продвинутый",
    score: 64,
    date: "2 дня назад",
    href: "/trainer/session/sess-102?direction=sales&methodology=PASTOR&format=copywriting&view=evaluation",
  },
  {
    id: "sess-101",
    direction: "interview",
    title: "Поиск ошибок в стратегии кэширования API",
    formatLabel: "Поиск и исправление ошибок",
    meta: "Backend · Senior",
    score: 61,
    date: "3 дня назад",
    href: "/trainer/session/sess-101?direction=interview&format=bug_fix&view=evaluation",
  },
];

export default function HistoryPage() {
  const [filter, setFilter] = React.useState("all");

  const filtered = MOCK_HISTORY.filter((item) =>
    filter === "all" ? true : item.direction === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={filter}
          onChange={setFilter}
          options={[
            { id: "all", label: "Все сессии", badge: MOCK_HISTORY.length },
            { id: "sales", label: "Продажи и маркетинг" },
            { id: "interview", label: "Собеседования" },
          ]}
        />
        <div className="flex items-center gap-2 text-xs text-muted">
          <Filter className="h-3.5 w-3.5" />
          <span>Сортировка: сначала недавние</span>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <Card
            key={item.id}
            className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={item.direction === "sales" ? "accent" : "warm"}>
                  {item.direction === "sales" ? "Продажи" : "Собеседование"}
                </Badge>
                <Badge variant="outline">{item.formatLabel}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted">
                  <Calendar className="h-3 w-3" />
                  {item.date}
                </span>
              </div>
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <p className="text-xs text-muted">{item.meta}</p>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wider text-muted">
                  Итог
                </div>
                <div
                  className={`font-mono text-xl font-bold ${
                    item.score >= 80
                      ? "text-success"
                      : item.score >= 70
                        ? "text-accent"
                        : "text-warm"
                  }`}
                >
                  {item.score}/100
                </div>
              </div>
              <Link href={item.href}>
                <Button variant="outline" size="sm">
                  <span>Разбор</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
