"use client";

import { api, ApiError, saveBlob } from "./api";

/** The owner session is separate from the customer session and ends with the browser tab. */
const KEY = "kaveri_owner_session";
export const readOwner = (): string => {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};
export const writeOwner = (token: string): void => {
  try {
    if (token) sessionStorage.setItem(KEY, token);
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage is blocked: the session lasts until the page is reloaded.
  }
};

async function request(path: string, headers: Record<string, string>, method = "GET"): Promise<Response> {
  const res = await fetch(`/api/admin${path}`, { method, headers }).catch(() => {
    throw new ApiError("The connection dropped. Try again.", 0);
  });
  if (res.ok) return res;
  const body = (await res.json().catch(() => null)) as { detail?: unknown } | null;
  const denied = res.status === 401 || res.status === 403;
  throw new ApiError(denied && headers["X-Admin-Token"] ? "This token is not correct." : typeof body?.detail === "string" ? body.detail : `The server replied with error ${res.status}.`, res.status);
}

/** Signs in with the owner token, or with the current account when it is an admin account. */
export async function openOwner(adminToken: string): Promise<string> {
  if (!adminToken) return (await api<{ token: string }>("/api/admin/session", "POST")).token;
  const res = await request("/session", { "X-Admin-Token": adminToken }, "POST");
  return ((await res.json()) as { token: string }).token;
}

export const ownerGet = async <T>(session: string, path: string): Promise<T> => (await (await request(path, { Authorization: `Bearer ${session}` })).json()) as T;
export const ownerCsv = async (session: string, type: string): Promise<void> => saveBlob(await (await request(`/export?type=${type}`, { Authorization: `Bearer ${session}` })).blob(), `kaveri-${type}.csv`);

export type Overview = {
  storage_mode: string;
  storage_detail: string;
  kpis: Record<"users_total" | "users_new_7d" | "users_active_7d" | "assistants" | "documents" | "deployments" | "runs_total" | "runs_completed" | "runs_failed" | "feedback_total" | "feedback_open_7d", number>;
};
export type OwnerUser = { email: string; org: string; status: string; created_at: string; last_activity: string; counts: { assistants?: number; documents?: number; training_runs?: number } };
export type OwnerMessage = { id: string; owner_email: string; kind: string; message: string; page: string; created_at: string };
export type OwnerRun = { id: string; owner_email: string; output_model_name: string; base_model_id: string; status: string; error_message: string; created_at: string };
export type OwnerEvent = { time: string; email: string; action: string; detail: string; status: string };
