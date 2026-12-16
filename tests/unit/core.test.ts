import { describe, expect, it } from "vitest";
import { INTERVIEW_FORMATS, SALES_METHODOLOGIES } from "@/lib/constants";
import {
  INTERVIEW_KNOWLEDGE_BASE,
  SALES_KNOWLEDGE_BASE,
} from "@/lib/knowledge-base";
import { computeAdaptiveLevel } from "@/lib/ai/engine";
import { buildSystemPrompt } from "@/lib/ai/prompts";
import { signSessionToken, verifySessionToken } from "@/lib/auth";

describe("Core domain constants & knowledge base", () => {
  it("contains all 12 sales methodologies in both constants and knowledge base", () => {
    const expectedIds = [
      "PAS",
      "AIDA",
      "BAB",
      "4P",
      "4U",
      "FAB",
      "ACCA",
      "PASTOR",
      "QUEST",
      "SLAP",
      "STAR",
      "HSO",
    ];
    expect(SALES_METHODOLOGIES.map((m) => m.id)).toEqual(expectedIds);
    expect(SALES_KNOWLEDGE_BASE.map((m) => m.id)).toEqual(expectedIds);
  });

  it("contains all 5 interview formats", () => {
    const expectedFormats = [
      "free_answer",
      "quiz",
      "simulation",
      "case_study",
      "bug_fix",
    ];
    expect(INTERVIEW_FORMATS.map((f) => f.id)).toEqual(expectedFormats);
    expect(INTERVIEW_KNOWLEDGE_BASE.map((f) => f.id)).toEqual(expectedFormats);
  });
});

describe("Adaptive difficulty calculation", () => {
  it("promotes difficulty when recent average is >= 85", () => {
    expect(computeAdaptiveLevel("intermediate", [86, 90, 88])).toBe("advanced");
    expect(computeAdaptiveLevel("middle", [92, 89])).toBe("advanced");
  });

  it("lowers difficulty when recent average is < 55", () => {
    expect(computeAdaptiveLevel("advanced", [45, 50, 48])).toBe("intermediate");
    expect(computeAdaptiveLevel("junior", [40, 42])).toBe("beginner");
  });

  it("keeps level unchanged on average around 70", () => {
    expect(computeAdaptiveLevel("intermediate", [70, 72, 68])).toBe(
      "intermediate"
    );
  });
});

describe("AI prompt builder", () => {
  it("builds sales prompt with methodology steps and client persona", () => {
    const prompt = buildSystemPrompt(
      {
        direction: "SALES",
        format: "objections",
        methodology: "PASTOR",
        sphere: "B2B SaaS",
        difficulty: "advanced",
        clientPersona: "aggressive",
      },
      "intermediate"
    );

    expect(prompt).toContain("PASTOR");
    expect(prompt).toContain("Агрессивный");
    expect(prompt).toContain("B2B SaaS");
  });

  it("builds interview prompt with job description and exam mode guard", () => {
    const prompt = buildSystemPrompt(
      {
        direction: "INTERVIEW",
        format: "bug_fix",
        specialization: "Backend Node.js",
        difficulty: "senior",
        isExamMode: true,
        customScenario: {
          jobDescription: "Требуется знание PostgreSQL, Redis и TypeScript.",
        },
      },
      "advanced"
    );

    expect(prompt).toContain("РЕЖИМ ЭКЗАМЕНА");
    expect(prompt).toContain("PostgreSQL, Redis и TypeScript");
    expect(prompt).toContain("bug_fix");
  });
});

describe("JWT session tokens", () => {
  it("signs and verifies a valid user payload and rejects tampered tokens", async () => {
    const token = await signSessionToken({
      id: "user_123",
      name: "Тестовый Пользователь",
      email: "test@example.com",
      isGuest: false,
      currentLevel: "intermediate",
    });

    const decoded = await verifySessionToken(token);
    expect(decoded).toEqual({
      id: "user_123",
      name: "Тестовый Пользователь",
      email: "test@example.com",
      isGuest: false,
      currentLevel: "intermediate",
    });

    const invalid = await verifySessionToken(`${token}tampered`);
    expect(invalid).toBeNull();
  });
});
