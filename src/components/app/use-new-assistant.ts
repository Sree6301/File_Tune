"use client";

import { useRef } from "react";
import { nameFromFile } from "@/lib/format";
import { createAssistant } from "@/lib/workspace";

/** Creates the assistant when its first file arrives, and only once even if several are added. */
export function useNewAssistant(name: string) {
  const made = useRef<Promise<{ id: string; kbId: string }> | null>(null);
  const id = useRef("");

  const getKb = async (source: string): Promise<string> => {
    made.current ??= createAssistant(name.trim() || nameFromFile(source));
    try {
      const result = await made.current;
      id.current = result.id;
      return result.kbId;
    } catch (e) {
      made.current = null; // let the next file try again
      throw e;
    }
  };
  return { getKb, assistantId: () => id.current };
}
