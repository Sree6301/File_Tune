import type { Plan } from "./types";

/** The same numbers as backend/kaveri_core/plans.py, which is what is enforced. Change both together. */
export const PLANS: Plan[] = [
  { id: "free", name: "Free", rupees: 0, questions: 1000, assistants: 3, agents: 3, trainings: 3, rows: 500 },
  { id: "plus", name: "Plus", rupees: 499, questions: 10000, assistants: 15, agents: 15, trainings: 20, rows: 3000 },
  { id: "pro", name: "Pro", rupees: 1499, questions: 50000, assistants: 0, agents: 0, trainings: 100, rows: 10000 },
];
export const PLAN_FOR: Record<Plan["id"], string> = { free: "To try Kaveri with your own files", plus: "For one business with a busy website", pro: "For several websites or an agency" };

const n = (value: number, what: string) => (value ? `${value.toLocaleString("en-IN")} ${what}` : `Unlimited ${what}`);
export const features = (p: Plan): string[] => [
  n(p.questions, "questions from visitors a month"), n(p.assistants, "assistants"), n(p.agents, "agents"), n(p.trainings, "trainings a month"), n(p.rows, "examples in each training"),
];
