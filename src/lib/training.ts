"use client";

import { api } from "./api";
import type { Bits, Dataset, LocalStatus, Method, Vault } from "./types";

export const MIN_ROWS = 10;

export const RUN_STATUS: Record<string, { kind: "good" | "info" | "bad" | "plain"; label: string }> = {
  done: { kind: "good", label: "Finished" },
  completed: { kind: "good", label: "Finished" },
  running: { kind: "info", label: "Training" },
  collecting: { kind: "info", label: "Saving" },
  queued: { kind: "info", label: "Waiting for a GPU" },
  waiting: { kind: "info", label: "Not started" },
  failed: { kind: "bad", label: "Did not finish" },
  stopped: { kind: "plain", label: "Stopped" },
};
export const isActive = (status: string) => ["running", "queued", "waiting", "collecting"].includes(status);
export const PLACE = { kaggle: "on Kaggle", colab: "in Google Colab", computer: "on your computer", local: "on this computer" } as const;

/** Which compression goes with which method. The server checks the same rule. */
export const BITS_FOR: Record<Method, Bits[]> = { qlora: ["4bit", "8bit"], lora: ["16bit"], dora: ["4bit", "8bit", "16bit"], full: ["16bit"] };

/** The hosted website has no access to a computer, so any failure here means "not local". */
export const loadComputer = (): Promise<LocalStatus> => api<LocalStatus>("/api/local/status").catch((): LocalStatus => ({ local: false }));

export const loadVault = () => api<Vault>("/api/v3/vault/status");
export const bothConnected = (vault: Vault) => vault.huggingface.connected && vault.kaggle.connected;

export async function saveDataset(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  return (await api<{ dataset: Dataset }>("/api/v3/datasets/upload", "POST", form)).dataset.id;
}

export const slug = (name: string): string => name.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "my-model";
export const suggestedRounds = (rows: number): number => (rows < 40 ? 10 : rows < 200 ? 3 : 2);
export const setupPath = (dataset: string, model: string) => `/app/training/data/${dataset}${model ? `?model=${encodeURIComponent(model)}` : ""}`;
