export type SessionDirection = "SALES" | "INTERVIEW";

export interface CustomScenarioPayload {
  title?: string;
  productOrRole?: string;
  targetAudience?: string;
  context?: string;
  jobDescription?: string;
}

export interface SessionConfigInput {
  direction: SessionDirection;
  format: string;
  methodology?: string | null;
  sphere?: string | null;
  specialization?: string | null;
  difficulty: string;
  clientPersona?: string | null;
  isExamMode?: boolean;
  timeLimitSec?: number | null;
  customScenario?: CustomScenarioPayload | null;
}

export interface InitialTaskResult {
  openingMessage: string;
  contextSummary: string;
}

export interface DialogTurnResult {
  aiReply: string;
  stepScore: number | null;
  feedback: string | null;
}

export interface EvaluationCriterion {
  name: string;
  score: number;
  comment: string;
}

export interface MethodologyChecklistItem {
  step: string;
  passed: boolean;
  note: string;
}

export interface EvaluationResult {
  overallScore: number;
  summary: string;
  criteria: EvaluationCriterion[];
  methodologyChecklist: MethodologyChecklistItem[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  improvedAnswer: string;
  weakTopics: string[];
  suggestedNextLevel: "beginner" | "intermediate" | "advanced" | "expert";
}

export interface LearningPlanStep {
  step: number;
  title: string;
  description: string;
  direction: "SALES" | "INTERVIEW";
  format: string;
  methodology?: string | null;
  targetScore: number;
  status: "done" | "current" | "pending";
}

export interface GeneratedLearningPlan {
  summary: string;
  weakTopics: Array<{ topic: string; area: string; currentScore: number }>;
  recommendations: string[];
  roadmapSteps: LearningPlanStep[];
}
