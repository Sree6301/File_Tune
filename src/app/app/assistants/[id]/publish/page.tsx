"use client";

import { useAssistant } from "@/components/app/assistant-context";
import { PublishPanel } from "@/components/app/publish-panel";

export default function PublishScreen() {
  return <PublishPanel {...useAssistant()} />;
}
