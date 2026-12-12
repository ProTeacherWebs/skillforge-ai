"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Play, Plus, Trash2 } from "lucide-react";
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
import { Input, Select, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";

interface ScenarioItem {
  id: string;
  direction: "SALES" | "INTERVIEW";
  title: string;
  productOrRole: string;
  targetAudience: string;
  context: string;
}

export default function ScenariosPage() {
  const router = useRouter();
  const [scenarios, setScenarios] = React.useState<ScenarioItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [direction, setDirection] = React.useState<"SALES" | "INTERVIEW">(
    "SALES"
  );
  const [title, setTitle] = React.useState("");
  const [productOrRole, setProductOrRole] = React.useState("");
  const [targetAudience, setTargetAudience] = React.useState("");
  const [context, setContext] = React.useState("");

  React.useEffect(() => {
    fetch("/api/scenarios")
      .then((res) => (res.ok ? res.json() : { scenarios: [] }))
      .then((data: { scenarios?: ScenarioItem[] }) => {
        setScenarios(data.scenarios ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !productOrRole.trim()) return;

    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction,
          title: title.trim(),
          productOrRole: productOrRole.trim(),
          targetAudience: targetAudience.trim() || "Не указана",
          context: context.trim() || "Стандартный тренировочный контекст",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не удалось сохранить сценарий");
        return;
      }

      setScenarios((prev) => [data.scenario as ScenarioItem, ...prev]);
      setTitle("");
      setProductOrRole("");
      setTargetAudience("");
      setContext("");
      setModalOpen(false);
    } catch {
      setError("Ошибка сети при сохранении сценария");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Не удалось удалить сценарий");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Ошибка сети при удалении сценария");
    }
  };

  const handleRunScenario = async (item: ScenarioItem) => {
    setError(null);
    setStartingId(item.id);
    try {
      const sessionId = await startTrainingSession({
        direction: item.direction,
        format: "simulation",
        methodology: item.direction === "SALES" ? "PAS" : null,
        sphere: item.direction === "SALES" ? "B2B SaaS" : null,
        specialization:
          item.direction === "INTERVIEW" ? item.productOrRole : null,
        difficulty: "intermediate",
        clientPersona: item.direction === "SALES" ? "skeptical" : null,
        customScenario: {
          title: item.title,
          productOrRole: item.productOrRole,
          targetAudience: item.targetAudience,
          context: item.context,
        },
      });
      router.push(`/trainer/session/${sessionId}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось запустить сценарий"
      );
      setStartingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">
          Создавайте собственные сценарии с описанием продукта, аудитории или
          требований позиции — они сохраняются в вашем аккаунте в Neon.
        </p>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Создать сценарий</span>
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-danger/30 bg-red-500/10 p-4 text-xs text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-accent" />
          <span>Загрузка сценариев...</span>
        </div>
      ) : scenarios.length === 0 ? (
        <Card className="p-8 text-center">
          <h2 className="text-base font-semibold text-ink">
            У вас пока нет собственных сценариев
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Нажмите «Создать сценарий», чтобы задать свой продукт, целевую
            аудиторию или требования позиции.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scenarios.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={item.direction === "SALES" ? "accent" : "warm"}
                  >
                    {item.direction === "SALES" ? "Продажи" : "Собеседование"}
                  </Badge>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    aria-label="Удалить сценарий"
                    className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <CardTitle className="mt-2">{item.title}</CardTitle>
                <CardDescription>{item.productOrRole}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5 rounded-xl border border-line bg-subtle/50 p-3 text-xs">
                  <div>
                    <span className="font-semibold text-ink">
                      Аудитория / стек:{" "}
                    </span>
                    <span className="text-muted">{item.targetAudience}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-ink">Контекст: </span>
                    <span className="text-muted">{item.context}</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  disabled={startingId !== null}
                  onClick={() => handleRunScenario(item)}
                >
                  {startingId === item.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {startingId === item.id
                      ? "AI готовит задание..."
                      : "Запустить тренировку"}
                  </span>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Новый тренировочный сценарий"
        description="Опишите продукт, услугу или вакансию для персональной симуляции"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              Направление
            </label>
            <Select
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as "SALES" | "INTERVIEW")
              }
            >
              <option value="SALES">Продажи и маркетинг</option>
              <option value="INTERVIEW">Подготовка к собеседованию</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              Название сценария
            </label>
            <Input
              required
              placeholder="Например: Питч новой подписки корпоративным клиентам"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              {direction === "SALES" ? "Продукт / услуга" : "Роль / позиция"}
            </label>
            <Input
              required
              placeholder={
                direction === "SALES"
                  ? "Что продаёте и по какой цене"
                  : "Например: Middle Product Manager"
              }
              value={productOrRole}
              onChange={(e) => setProductOrRole(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              {direction === "SALES"
                ? "Целевая аудитория"
                : "Ключевые требования / стек"}
            </label>
            <Input
              placeholder="Кто принимает решение или какие навыки проверяются"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              Контекст и вводные
            </label>
            <Textarea
              placeholder="Опишите возражения клиента или особенности проекта..."
              value={context}
              onChange={(e) => setContext(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setModalOpen(false)}
            >
              Отмена
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Сохраняем..." : "Сохранить сценарий"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
