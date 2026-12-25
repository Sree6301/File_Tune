"use client";

import { api } from "./api";
import type { Assistant, AssistantView, Deploy, Doc, SuggestedQuestion } from "./types";

const INSTRUCTIONS = "Answer only from the uploaded files and name the source.";
export const BUILTIN_MODEL = "builtin:extractive-rag";

export async function loadAssistants(): Promise<AssistantView[]> {
  const [a, d, f] = await Promise.all([
    api<{ assistants: Assistant[] }>("/api/ws/assistants"),
    api<{ deploys: Deploy[] }>("/api/ws/deploys"),
    api<{ documents: Doc[] }>("/api/ws/documents"),
  ]);
  return a.assistants.map((assistant) => {
    const files = f.documents.filter((doc) => doc.kb_id === assistant.kb_id);
    return {
      ...assistant,
      files,
      live: d.deploys.find((x) => x.assistant_id === assistant.id && x.status === "live") ?? null,
      ready: files.filter((x) => x.status === "indexed").length,
      failed: files.filter((x) => x.status === "failed").length,
    };
  });
}

export async function loadAssistant(id: string): Promise<AssistantView> {
  const found = (await loadAssistants()).find((a) => a.id === id);
  if (!found) throw new Error("This assistant was not found. It may have been deleted.");
  return found;
}

export async function createAssistant(name: string): Promise<{ id: string; kbId: string }> {
  const kb = (await api<{ knowledge_base: { id: string } }>("/api/ws/kb", "POST", { name: `${name} files` })).knowledge_base;
  const { assistant } = await api<{ assistant: Assistant }>("/api/ws/assistants", "POST", { name, kb_id: kb.id, instructions: INSTRUCTIONS });
  return { id: assistant.id, kbId: kb.id };
}

export type UploadResult = { ok: boolean; error?: string; pii_redacted: number; cloud_saved?: boolean; suggested_questions?: SuggestedQuestion[] };

export async function uploadDocument(kbId: string, file: File): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  const result = await api<UploadResult>(`/api/ws/kb/${kbId}/documents`, "POST", form);
  if (!result.ok) throw new Error(result.error || "No text could be read from this file.");
  return result;
}

export async function addWebsite(kbId: string, url: string): Promise<number> {
  const r = await api<{ pages: { ok: boolean; error?: string }[] }>(`/api/ws/kb/${kbId}/website`, "POST", { url, pages: 5 });
  const good = r.pages.filter((p) => p.ok).length;
  if (!good) throw new Error(r.pages[0]?.error || "No page could be read.");
  return good;
}

/** Removes the assistant with its live chat, and its files when no other assistant reads them. */
export async function deleteAssistant({ id, kb_id }: AssistantView): Promise<void> {
  const [{ deploys }, { assistants }] = await Promise.all([
    api<{ deploys: Deploy[] }>("/api/ws/deploys"),
    api<{ assistants: Assistant[] }>("/api/ws/assistants"),
  ]);
  for (const d of deploys.filter((x) => x.assistant_id === id)) await api(`/api/ws/deploys/${d.id}`, "DELETE");
  await api(`/api/ws/assistants/${id}`, "DELETE");
  if (kb_id && !assistants.some((x) => x.id !== id && x.kb_id === kb_id)) await api(`/api/ws/kb/${kb_id}`, "DELETE");
}

/** Stores the owner's answer, then asks the assistant again to prove that it is used. */
export async function saveCorrection(item: { kb_id: string; assistant_id: string; question: string; wrong: string }, answer: string): Promise<void> {
  const { correction } = await api<{ correction: { id: string } }>("/api/ws/corrections/propose", "POST", {
    kb_id: item.kb_id, question: item.question, wrong_answer: item.wrong, suggested_answer: answer,
  });
  await api(`/api/ws/corrections/${correction.id}/approve`, "POST", { approved: true, approved_answer: answer, source_note: "Answer written by the owner" });
  const check = await api<{ ok: boolean }>(`/api/ws/assistants/${item.assistant_id}/test`, "POST", { message: item.question });
  if (!check.ok) throw new Error("The answer was saved, but the test did not return it. Please ask the question again.");
}
