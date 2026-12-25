"use client";

const TOKEN_KEY = "kaveri_unified_token";
const SESSION_EVENT = "kaveri:session";

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

let memoryToken: string | null = null;

export function getToken(): string {
  if (memoryToken !== null) return memoryToken;
  if (typeof window === "undefined") return "";
  try {
    memoryToken = localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    memoryToken = ""; // storage blocked: the session lasts until the tab closes
  }
  return memoryToken;
}

export function setToken(token: string): void {
  memoryToken = token;
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Kept in memory only.
  }
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Ends the session and opens the home page. A full page load also clears everything held in memory. */
export function leave(): void {
  setToken("");
  window.location.replace("/");
}

export function onSessionChange(listener: () => void): () => void {
  const fromOtherTab = (e: StorageEvent) => {
    if (e.key !== TOKEN_KEY) return;
    memoryToken = e.newValue ?? "";
    listener();
  };
  window.addEventListener(SESSION_EVENT, listener);
  window.addEventListener("storage", fromOtherTab);
  return () => {
    window.removeEventListener(SESSION_EVENT, listener);
    window.removeEventListener("storage", fromOtherTab);
  };
}

export const isLocalSite = (): boolean =>
  typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);

/** Local tools only answer a browser on the same computer, so they are called without the /api proxy. */
const resolveUrl = (path: string): string =>
  path.startsWith("/api/local/") && isLocalSite() ? `http://127.0.0.1:8000${path}` : path;

function readMessage(body: unknown, status: number): string {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string" && detail) return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === "string") return detail[0].msg;
  if (status === 502 || status === 503 || status === 504) return "The server is starting up. Wait a moment, then try again.";
  return `Something went wrong on our side (error ${status}). Please try again.`;
}

async function send(path: string, init: RequestInit): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let res: Response;
  try {
    res = await fetch(resolveUrl(path), { ...init, headers });
  } catch {
    throw new ApiError("The connection dropped. Check your internet and try again.", 0);
  }
  if (res.ok) return res;
  const body: unknown = await res.json().catch(() => null);
  if (res.status === 401 && token && !path.startsWith("/api/v3/auth/login")) {
    if (getToken() === token) setToken(""); // a late reply must not end a newer session
    throw new ApiError("Your sign-in expired. Please sign in again.", 401);
  }
  throw new ApiError(readMessage(body, res.status), res.status);
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export async function api<T = Record<string, unknown>>(path: string, method: Method = "GET", body?: object | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await send(path, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });
  const data: unknown = await res.json().catch(() => null);
  if (data === null) throw new ApiError("The server sent an unreadable reply. Please try again.", res.status);
  return data as T;
}

export async function download(path: string, filename: string, json?: object): Promise<void> {
  const res = await send(path, {
    method: json ? "POST" : "GET",
    headers: json ? { "Content-Type": "application/json" } : undefined,
    body: json ? JSON.stringify(json) : undefined,
  });
  saveBlob(await res.blob(), filename);
}

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const errorText = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong. Please try again.");
