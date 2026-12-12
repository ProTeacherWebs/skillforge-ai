"use client";

import * as React from "react";
import Link from "next/link";
import { Play, Plus, Trash2 } from "lucide-react";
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
  direction: "sales" | "interview";
  title: string;
  productOrRole: string;
  targetAudience: string;
  context: string;
}

const INITIAL_SCENARIOS: ScenarioItem[] = [
  {
    id: "sc-1",
    direction: "sales",
    title: "Внедрение корпоративного AI-ассистента",
    productOrRole: "SaaS-платформа автоматизации поддержки (49 000 ₽/мес)",
    targetAudience: "Руководители клиентского сервиса в e-commerce",
    context:
      "Клиент опасается сложной интеграции с 1С и не верит в окупаемость за 2 месяца.",
  },
  {
    id: "sc-2",
    direction: "interview",
    title: "Собеседование на Senior Frontend (FinTech)",
    productOrRole: "Senior React / TypeScript Engineer",
    targetAudience: "Платёжный шлюз высокой нагрузки",
    context:
      "Фокус на отказоустойчивость форм оплаты, оптимизацию рендеринга таблиц и безопасность.",
  },
];

export default function ScenariosPage() {
  const [scenarios, setScenarios] =
    React.useState<ScenarioItem[]>(INITIAL_SCENARIOS);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [direction, setDirection] = React.useState<"sales" | "interview">(
    "sales"
  );
  const [title, setTitle] = React.useState("");
  const [productOrRole, setProductOrRole] = React.useState("");
  const [targetAudience, setTargetAudience] = React.useState("");
  const [context, setContext] = React.useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !productOrRole.trim()) return;

    const newItem: ScenarioItem = {
      id: `sc-${Date.now()}`,
      direction,
      title: title.trim(),
      productOrRole: productOrRole.trim(),
      targetAudience: targetAudience.trim() || "Не указана",
      context: context.trim() || "Стандартный тренировочный контекст",
    };

    setScenarios((prev) => [newItem, ...prev]);
    setTitle("");
    setProductOrRole("");
    setTargetAudience("");
    setContext("");
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted">
            Создавайте собственные сценарии с описанием продукта, аудитории или
            требований позиции.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Создать сценарий</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {scenarios.map((item) => (
          <Card key={item.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge
                  variant={item.direction === "sales" ? "accent" : "warm"}
                >
                  {item.direction === "sales" ? "Продажи" : "Собеседование"}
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
                  <span className="font-semibold text-ink">Аудитория / стек: </span>
                  <span className="text-muted">{item.targetAudience}</span>
                </div>
                <div>
                  <span className="font-semibold text-ink">Контекст: </span>
                  <span className="text-muted">{item.context}</span>
                </div>
              </div>

              <Link
                href={`/trainer/session/${item.id}?direction=${item.direction}`}
              >
                <Button variant="outline" size="sm" className="w-full">
                  <Play className="h-3.5 w-3.5" />
                  <span>Запустить тренировку</span>
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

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
                setDirection(e.target.value as "sales" | "interview")
              }
            >
              <option value="sales">Продажи и маркетинг</option>
              <option value="interview">Подготовка к собеседованию</option>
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
              {direction === "sales" ? "Продукт / услуга" : "Роль / позиция"}
            </label>
            <Input
              required
              placeholder={
                direction === "sales"
                  ? "Что продаёте и по какой цене"
                  : "Например: Middle Product Manager"
              }
              value={productOrRole}
              onChange={(e) => setProductOrRole(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted">
              {direction === "sales"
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
            <Button type="submit">Сохранить сценарий</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
