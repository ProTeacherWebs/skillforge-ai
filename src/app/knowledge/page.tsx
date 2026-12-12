"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Search } from "lucide-react";
import { INTERVIEW_FORMATS, SALES_METHODOLOGIES } from "@/lib/constants";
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
import { Tabs } from "@/components/ui/tabs";

export default function KnowledgePage() {
  const [tab, setTab] = React.useState("sales");
  const [search, setSearch] = React.useState("");

  const query = search.trim().toLowerCase();

  const filteredSales = SALES_METHODOLOGIES.filter(
    (m) =>
      m.name.toLowerCase().includes(query) ||
      m.fullName.toLowerCase().includes(query) ||
      m.summary.toLowerCase().includes(query) ||
      m.bestFor.toLowerCase().includes(query)
  );

  const filteredInterview = INTERVIEW_FORMATS.filter(
    (f) =>
      f.name.toLowerCase().includes(query) ||
      f.description.toLowerCase().includes(query)
  );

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
              badge: SALES_METHODOLOGIES.length,
            },
            {
              id: "interview",
              label: "5 форматов собеседований",
              badge: INTERVIEW_FORMATS.length,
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

      {tab === "sales" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredSales.map((m) => (
            <Card key={m.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="accent" className="font-mono text-xs">
                    {m.name}
                  </Badge>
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
                    Практический пример
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink">
                    «{m.example}»
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-muted">{m.bestFor}</span>
                  <Link
                    href={`/trainer/session/kb-${m.id}?direction=sales&methodology=${m.id}`}
                  >
                    <Button size="sm" variant="outline">
                      <span>Отработать</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredInterview.map((fmt) => (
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
                <Link
                  href={`/trainer/session/kb-${fmt.id}?direction=interview&format=${fmt.id}`}
                >
                  <Button size="sm" variant="outline" className="w-full">
                    <span>Запустить тренировку формата</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
