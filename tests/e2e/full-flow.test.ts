import "dotenv/config";
import { afterAll, describe, expect, it } from "vitest";
import { getPrisma, isDatabaseConfigured } from "@/lib/db";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3001";

let guestCookie = "";
let guestUserId = "";
let createdResumeCode = "";

function extractCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return "";
  const match = setCookieHeader.match(/sf_session=[^;]+/);
  return match ? match[0] : "";
}

describe("SkillForge AI E2E flow", () => {
  afterAll(async () => {
    if (!isDatabaseConfigured()) return;
    const prisma = getPrisma();
    if (guestUserId) {
      await prisma.user
        .delete({ where: { id: guestUserId } })
        .catch(() => {});
    }
    if (createdResumeCode) {
      await prisma.resumeGapToken
        .delete({ where: { shortCode: createdResumeCode } })
        .catch(() => {});
    }
    await prisma.$disconnect();
  });

  it("1. Serves all web routes and telegram health endpoint with HTTP 200", async () => {
    const routes = [
      "/",
      "/trainer/sales",
      "/trainer/interview",
      "/trainer/exam",
      "/history",
      "/learning-plan",
      "/knowledge",
      "/scenarios",
      "/login",
      "/api/telegram/webhook",
    ];

    for (const route of routes) {
      const res = await fetch(`${BASE_URL}${route}`);
      expect(res.status, `Route ${route} should return 200`).toBe(200);
    }
  });

  it("2. Resume-gap open API creates short link and /resume/[token] renders it", async () => {
    const createRes = await fetch(`${BASE_URL}/api/integrations/resume-gap`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobTitle: "E2E Fullstack TypeScript Engineer",
        matchPercentage: 72,
        missingSkills: ["GraphQL", "WebSockets", "Vitest"],
        jobDescription:
          "Требуется разработчик Next.js, PostgreSQL, GraphQL и покрытием кода автотестами на Vitest.",
      }),
    });

    expect(createRes.status).toBe(201);
    expect(createRes.headers.get("access-control-allow-origin")).toBe("*");

    const created = (await createRes.json()) as {
      shortCode: string;
      webUrl: string;
      jobTitle: string;
      missingSkills: string[];
    };
    expect(created.shortCode).toHaveLength(8);
    expect(created.webUrl).toContain(`/resume/${created.shortCode}`);
    createdResumeCode = created.shortCode;

    const getRes = await fetch(
      `${BASE_URL}/api/integrations/resume-gap?code=${created.shortCode}`
    );
    expect(getRes.status).toBe(200);
    const fetched = (await getRes.json()) as {
      jobTitle: string;
      missingSkills: string[];
    };
    expect(fetched.jobTitle).toBe("E2E Fullstack TypeScript Engineer");
    expect(fetched.missingSkills).toContain("Vitest");

    const pageRes = await fetch(`${BASE_URL}/resume/${created.shortCode}`);
    expect(pageRes.status).toBe(200);
    const html = await pageRes.text();
    expect(html).toContain("E2E Fullstack TypeScript Engineer");
    expect(html).toContain("GraphQL");
  });

  it("3. Authenticates guest user and performs custom scenario CRUD", async () => {
    const guestRes = await fetch(`${BASE_URL}/api/auth/guest`, {
      method: "POST",
    });
    expect(guestRes.status).toBe(201);

    guestCookie = extractCookie(guestRes.headers.get("set-cookie"));
    expect(guestCookie).toContain("sf_session=");

    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: guestCookie },
    });
    expect(meRes.status).toBe(200);
    const meData = (await meRes.json()) as {
      user: { id: string; isGuest: boolean } | null;
    };
    expect(meData.user?.id).toBeTruthy();
    expect(meData.user?.isGuest).toBe(true);
    guestUserId = meData.user!.id;

    const scCreateRes = await fetch(`${BASE_URL}/api/scenarios`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: guestCookie,
      },
      body: JSON.stringify({
        direction: "SALES",
        title: "E2E Сценарий B2B CRM",
        productOrRole: "Облачная CRM для логистики",
        targetAudience: "Директора транспортных компаний",
        context: "Клиент считает внедрение слишком долгим.",
      }),
    });
    expect(scCreateRes.status).toBe(201);
    const scCreated = (await scCreateRes.json()) as {
      scenario: { id: string; title: string };
    };

    const scListRes = await fetch(`${BASE_URL}/api/scenarios`, {
      headers: { Cookie: guestCookie },
    });
    expect(scListRes.status).toBe(200);
    const scList = (await scListRes.json()) as {
      scenarios: Array<{ id: string }>;
    };
    expect(scList.scenarios.some((s) => s.id === scCreated.scenario.id)).toBe(
      true
    );

    const scDelRes = await fetch(
      `${BASE_URL}/api/scenarios/${scCreated.scenario.id}`,
      {
        method: "DELETE",
        headers: { Cookie: guestCookie },
      }
    );
    expect(scDelRes.status).toBe(200);
  });

  it("4. Runs full AI sales session (start -> hint -> turn -> 100-point eval -> analytics)", async () => {
    const startRes = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: guestCookie,
      },
      body: JSON.stringify({
        direction: "SALES",
        format: "objections",
        methodology: "PAS",
        sphere: "B2B SaaS",
        difficulty: "intermediate",
        clientPersona: "skeptical",
      }),
    });
    expect(startRes.status).toBe(201);
    const started = (await startRes.json()) as {
      session: { id: string };
      messages: Array<{ role: string; content: string }>;
    };
    expect(started.session.id).toBeTruthy();
    expect(started.messages[0]?.content.length).toBeGreaterThan(15);

    const sessionId = started.session.id;

    const hintRes = await fetch(`${BASE_URL}/api/sessions/${sessionId}/hint`, {
      method: "POST",
      headers: { Cookie: guestCookie },
    });
    expect(hintRes.status).toBe(200);
    const hintData = (await hintRes.json()) as { hint: string };
    expect(hintData.hint.length).toBeGreaterThan(10);

    const msgRes = await fetch(`${BASE_URL}/api/sessions/${sessionId}/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: guestCookie,
      },
      body: JSON.stringify({
        content:
          "Понимаю ваш скепсис. Сейчас вы теряете до 25% лидов из-за ручной обработки за 2 часа. Наше решение автоматизирует первый контакт за 40 секунд и окупается за 4 недели. Давайте проведём пилот на 10 заявках?",
        inputType: "TEXT",
      }),
    });
    expect(msgRes.status).toBe(200);
    const msgData = (await msgRes.json()) as {
      userMessage: { content: string };
      aiMessage: { content: string };
    };
    expect(msgData.userMessage.content).toContain("25% лидов");
    expect(msgData.aiMessage.content.length).toBeGreaterThan(15);

    const completeRes = await fetch(
      `${BASE_URL}/api/sessions/${sessionId}/complete`,
      {
        method: "POST",
        headers: { Cookie: guestCookie },
      }
    );
    expect(completeRes.status).toBe(200);
    const completed = (await completeRes.json()) as {
      evaluation: {
        overallScore: number;
        criteria: Array<{ name: string; score: number }>;
        improvedAnswer: string;
      };
    };
    expect(completed.evaluation.overallScore).toBeGreaterThanOrEqual(0);
    expect(completed.evaluation.overallScore).toBeLessThanOrEqual(100);
    expect(completed.evaluation.criteria.length).toBeGreaterThan(0);
    expect(completed.evaluation.improvedAnswer.length).toBeGreaterThan(10);

    const analyticsRes = await fetch(`${BASE_URL}/api/analytics`, {
      headers: { Cookie: guestCookie },
    });
    expect(analyticsRes.status).toBe(200);
    const analytics = (await analyticsRes.json()) as {
      completedSessions: number;
      averageScore: number | null;
    };
    expect(analytics.completedSessions).toBeGreaterThanOrEqual(1);
    expect(typeof analytics.averageScore).toBe("number");
  });

  it("5. Exam mode enforces hint restriction with HTTP 403", async () => {
    const examRes = await fetch(`${BASE_URL}/api/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: guestCookie,
      },
      body: JSON.stringify({
        direction: "INTERVIEW",
        format: "simulation",
        specialization: "Backend (Node.js / PostgreSQL)",
        difficulty: "middle",
        isExamMode: true,
        timeLimitSec: 600,
      }),
    });
    expect(examRes.status).toBe(201);
    const examData = (await examRes.json()) as { session: { id: string } };

    const hintRes = await fetch(
      `${BASE_URL}/api/sessions/${examData.session.id}/hint`,
      {
        method: "POST",
        headers: { Cookie: guestCookie },
      }
    );
    expect(hintRes.status).toBe(403);
  });
});
