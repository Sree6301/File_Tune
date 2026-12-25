"use client";

import { FileArrowUpIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { TestBench } from "@/components/app/ask";
import { useAssistant } from "@/components/app/assistant-context";
import { Empty } from "@/components/app/parts";
import { api } from "@/lib/api";
import type { SuggestedQuestion } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

export default function TestScreen() {
  const { assistant } = useAssistant();
  const base = `/app/assistants/${assistant.id}`;
  const suggested = useResource(async () => (await api<{ suggested_questions?: SuggestedQuestion[] }>(`/api/ws/kb/${assistant.kb_id}/documents`)).suggested_questions ?? [], [assistant.kb_id]);

  if (!assistant.ready) {
    return <Empty icon={FileArrowUpIcon} title="It has nothing to read yet" action={<Link href={`${base}/files`} className="btn btn-main">Add files</Link>}>Add at least one readable file, then test the answers here.</Empty>;
  }
  return (
    <>
      <TestBench assistant={assistant} suggestions={(suggested.data ?? []).filter((s) => !s.label.includes("refusal")).map((s) => s.q)} />
      {!assistant.live && <div className="mt-6 flex flex-wrap items-center gap-4"><Link href={`${base}/publish`} className="btn btn-main">Next: publish</Link><span className="text-soft">When the answers look right.</span></div>}
    </>
  );
}
