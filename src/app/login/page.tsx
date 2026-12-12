"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogIn, Sparkles, UserPlus } from "lucide-react";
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
import { ThemeToggle } from "@/components/layout/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = React.useState("login");
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login" ? { email, password } : { name, email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Ошибка авторизации");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Не удалось связаться с сервером");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Не удалось войти в гостевой режим");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Ошибка сети при входе в гостевой режим");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>На дашборд</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12">
        <Card className="w-full max-w-md p-2">
          <CardHeader className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent font-mono text-sm font-bold text-white dark:text-[#0B1211]">
                SF
              </div>
              <div>
                <CardTitle>SkillForge AI</CardTitle>
                <CardDescription>
                  Личный кабинет и сохранение прогресса
                </CardDescription>
              </div>
            </div>

            <Tabs
              value={mode}
              onChange={(val) => {
                setMode(val);
                setError(null);
              }}
              className="w-full justify-center"
              options={[
                { id: "login", label: "Вход" },
                { id: "register", label: "Регистрация" },
              ]}
            />
          </CardHeader>

          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted">Имя</label>
                  <Input
                    required
                    placeholder="Александр"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Email</label>
                <Input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted">Пароль</label>
                <Input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Минимум 6 символов"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <div className="rounded-xl border border-danger/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-danger">
                  {error}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {mode === "login" ? (
                  <>
                    <LogIn className="h-4 w-4" />
                    <span>{loading ? "Входим..." : "Войти в аккаунт"}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    <span>
                      {loading ? "Создаём..." : "Зарегистрироваться"}
                    </span>
                  </>
                )}
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-line" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider text-muted">
                <span className="bg-surface px-2">или без регистрации</span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={loading}
              onClick={handleGuest}
            >
              <Sparkles className="h-4 w-4 text-accent" />
              <span>Продолжить в гостевом демо-режиме</span>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
