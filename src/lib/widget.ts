"use client";

import type { AssistantView, Deploy } from "./types";

/** How the website chat looks. It lives in the code the owner pastes; this browser remembers it. */
export type WidgetLook = { color: string; welcome: string; questions: string; whatsapp: string };

export const DEFAULT_LOOK: WidgetLook = { color: "#0C5C41", welcome: "", questions: "", whatsapp: "" };
const keyFor = (deployId: string) => `kaveri_look_${deployId}`;

export function readLook(deployId: string): WidgetLook {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(deployId)) ?? "{}") as Partial<WidgetLook>;
    return { ...DEFAULT_LOOK, ...Object.fromEntries(Object.entries(saved).filter(([, v]) => typeof v === "string" && v)) };
  } catch {
    return DEFAULT_LOOK;
  }
}

export function saveLook(deployId: string, look: WidgetLook): boolean {
  try {
    localStorage.setItem(keyFor(deployId), JSON.stringify(look));
    return true;
  } catch {
    return false;
  }
}

const escapeAttribute = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const attributes = (assistant: AssistantView, live: Deploy, look: WidgetLook): [string, string][] =>
  ([
    ["data-app", live.id],
    ["data-key", live.api_key],
    ["data-title", assistant.name],
    ["data-color", look.color],
    ["data-welcome", look.welcome],
    ["data-questions", look.questions],
    ["data-whatsapp", look.whatsapp],
  ] satisfies [string, string][]).filter(([, value]) => value);

export const widgetCode = (assistant: AssistantView, live: Deploy, look: WidgetLook): string =>
  `<script src="${window.location.origin}/api/v1/widget.js"\n${attributes(assistant, live, look).map(([k, v]) => `  ${k}="${escapeAttribute(v)}"`).join("\n")}></script>`;

export function closeWidget(): void {
  document.getElementById("kaveri-widget-root")?.remove();
}

/** Opens the real chat on this page, exactly as a visitor would see it. */
export function openWidget(assistant: AssistantView, live: Deploy, look: WidgetLook): Promise<void> {
  closeWidget();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/api/v1/widget.js";
    for (const [name, value] of attributes(assistant, live, look)) script.setAttribute(name, value);
    script.onload = () => {
      document.getElementById("kaveri-widget-btn")?.click();
      script.remove();
      resolve();
    };
    script.onerror = () => reject(new Error("The chat did not load. Please try again."));
    document.body.append(script);
  });
}
