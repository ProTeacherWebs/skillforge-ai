"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const emptySubscribe = () => () => {};

export interface ProgressPoint {
  date: string;
  sales: number | null;
  interview: number | null;
}

export function ProgressChart({ data }: { data: ProgressPoint[] }) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div className="flex h-[260px] w-full items-center justify-center rounded-xl bg-subtle/40 text-xs text-muted">
        Загрузка графика...
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[260px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-line bg-subtle/30 px-4 text-center">
        <p className="text-sm font-medium text-ink">
          Пока нет завершённых тренировок с оценками
        </p>
        <p className="mt-1 text-xs text-muted">
          Завершите первую сессию с оценкой по 100-балльной шкале, чтобы увидеть
          график динамики прогресса.
        </p>
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F766E" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#0F766E" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="interviewGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#D97706" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border-subtle)"
          />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              borderRadius: "12px",
              color: "var(--text-primary)",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="sales"
            name="Продажи и маркетинг"
            stroke="#0F766E"
            strokeWidth={2.2}
            connectNulls
            fill="url(#salesGrad)"
          />
          <Area
            type="monotone"
            dataKey="interview"
            name="Собеседования"
            stroke="#D97706"
            strokeWidth={2.2}
            connectNulls
            fill="url(#interviewGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
