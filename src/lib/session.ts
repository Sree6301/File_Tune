"use client";

import { useSyncExternalStore } from "react";
import { getToken, onSessionChange } from "./api";

/** False during server rendering and the first paint, then the real state. */
export const useSignedIn = (): boolean => useSyncExternalStore(onSessionChange, () => getToken() !== "", () => false);

/** Only paths inside this site are followed after signing in. */
export function safeNext(raw: string | null, fallback = "/app"): string {
  return raw && /^\/(app|admin)(\/|$|\?)/.test(raw) ? raw : fallback;
}
