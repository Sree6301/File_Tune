"use client";

import { createContext, use } from "react";
import type { AssistantView } from "@/lib/types";

type Value = { assistant: AssistantView; reload: () => Promise<void> };
export const AssistantContext = createContext<Value | null>(null);

export function useAssistant(): Value {
  const value = use(AssistantContext);
  if (!value) throw new Error("useAssistant must be used inside an assistant page");
  return value;
}
