"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  Compass,
  FilePlus2,
  History,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  Send,
  Timer,
  TrendingUp,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { SessionUser } from "@/lib/auth";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Дашборд", icon: LayoutDashboard },
  {
    href: "/trainer/sales",
    label: "Тренажёр продаж",
    icon: MessageSquareText,
    matchPrefix: "/trainer/sales",
  },
  {
    href: "/trainer/interview",
    label: "Собеседования",
    icon: Briefcase,
    matchPrefix: "/trainer/interview",
  },
  {
    href: "/trainer/exam",
    label: "Режим экзамена",
    icon: Timer,
    matchPrefix: "/trainer/exam",
  },
  { href: "/history", label: "История", icon: History },
  { href: "/learning-plan", label: "План обучения", icon: Compass },
  { href: "/knowledge", label: "База знаний", icon: BookOpen },
  { href: "/scenarios", label: "Мои сценарии", icon: FilePlus2 },
];

const PAGE_TITLES: Array<{ match: string; title: string; subtitle: string }> = [
  {
    match: "/trainer/sales",
    title: "Тренажёр продаж и маркетинга",
    subtitle: "12 методик, симуляции с клиентом и отработка возражений",
  },
  {
    match: "/trainer/interview",
    title: "Подготовка к собеседованиям",
    subtitle: "5 форматов интервью и разбор под конкретную вакансию",
  },
  {
    match: "/trainer/exam",
    title: "Режим экзамена",
    subtitle: "Ограничение по времени и оценка без подсказок",
  },
  {
    match: "/trainer/session",
    title: "Тренировочная сессия",
    subtitle: "Интерактивный диалог и объективная оценка по 100-балльной шкале",
  },
  {
    match: "/history",
    title: "История тренировок",
    subtitle: "Архив завершённых сессий, разбор ошибок и баллы",
  },
  {
    match: "/learning-plan",
    title: "Персональный план обучения",
    subtitle: "Рекомендации AI на основе сильных и слабых сторон",
  },
  {
    match: "/knowledge",
    title: "База знаний",
    subtitle: "Теория и практические примеры по методикам и интервью",
  },
  {
    match: "/scenarios",
    title: "Мои сценарии",
    subtitle: "Собственные кейсы для регулярных тренировок",
  },
  {
    match: "/",
    title: "Дашборд прогресса",
    subtitle: "Статистика навыков, слабые темы и быстрый старт",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [user, setUser] = React.useState<SessionUser | null>(null);

  React.useEffect(() => {
    if (pathname === "/login") return;
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: SessionUser | null }) => {
        if (active) setUser(data.user ?? null);
      })
      .catch(() => {
        if (active) setUser(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.refresh();
  };

  const currentPage =
    PAGE_TITLES.find((item) =>
      item.match === "/" ? pathname === "/" : pathname.startsWith(item.match)
    ) ?? PAGE_TITLES[PAGE_TITLES.length - 1];

  const isNavActive = (item: NavItem) => {
    if (item.href === "/") return pathname === "/";
    if (item.matchPrefix) return pathname.startsWith(item.matchPrefix);
    return pathname.startsWith(item.href);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white dark:text-[#0B1211] font-mono text-sm font-bold">
              SF
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-ink">
                SkillForge AI
              </div>
              <div className="text-[11px] text-muted">
                Профессиональный тренажёр
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Закрыть меню"
            className="rounded-lg p-1.5 text-muted hover:bg-subtle lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent font-semibold"
                    : "text-muted hover:bg-subtle hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-subtle/60 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-ink">
            <Send className="h-3.5 w-3.5 text-accent" />
            <span>Telegram и резюме</span>
          </div>
          <Badge variant="accent" className="px-2 py-0 text-[10px]">
            Webhook ready
          </Badge>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Бот для тренировок по inline-кнопкам и открытое API для конструктора
          резюме.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Мобильный оверлей */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Сайдбар (десктоп + мобильный drawer) */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-line bg-surface transition-transform duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Основная область */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Открыть меню"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-subtle lg:hidden cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-semibold tracking-tight text-ink sm:text-lg">
                  {currentPage.title}
                </h1>
                <p className="hidden truncate text-xs text-muted sm:block">
                  {currentPage.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Badge variant="outline" className="hidden sm:inline-flex gap-1.5 py-1">
                <TrendingUp className="h-3.5 w-3.5 text-accent" />
                <span>Адаптивный уровень:</span>
                <span className="font-mono font-semibold uppercase text-ink">
                  {user?.currentLevel ?? "Middle+"}
                </span>
              </Badge>
              {user ? (
                <div className="flex items-center gap-2">
                  <div className="hidden md:flex items-center gap-2 rounded-xl border border-line bg-subtle/50 px-3 py-1.5 text-xs font-medium text-ink">
                    <UserCheck className="h-3.5 w-3.5 text-accent" />
                    <span>{user.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    title="Выйти"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Выйти</span>
                  </Button>
                </div>
              ) : (
                <Link href="/login">
                  <Button variant="outline" size="sm">
                    <LogIn className="h-4 w-4" />
                    <span>Войти</span>
                  </Button>
                </Link>
              )}
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
