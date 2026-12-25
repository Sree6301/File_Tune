"use client";

import { PencilSimpleLineIcon, TrashIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useAssistant } from "@/components/app/assistant-context";
import { Empty, Loaded } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { api, errorText } from "@/lib/api";
import type { Correction } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

export default function CorrectionsScreen() {
  const { assistant } = useAssistant();
  const { confirm, toast } = useFeedback();
  const list = useResource(async () => (await api<{ corrections: Correction[] }>(`/api/ws/corrections?status=approved&kb_id=${encodeURIComponent(assistant.kb_id)}`)).corrections, [assistant.kb_id]);

  async function remove(c: Correction) {
    if (!(await confirm({ title: "Delete this answer?", text: "The assistant goes back to answering this question from your files.", action: "Delete answer" }))) return;
    try {
      await api(`/api/ws/corrections/${c.id}`, "DELETE");
      await list.reload();
    } catch (e) {
      toast(errorText(e));
    }
  }

  return (
    <Loaded resource={list}>
      {(rows) =>
        rows.length ? (
          <ul className="panel divide-y divide-line">
            {rows.map((c) => (
              <li key={c.id} className="flex items-start gap-4 py-4 pr-3 pl-6">
                <div className="min-w-0 flex-1"><p className="font-semibold">{c.question}</p><p className="mt-1 whitespace-pre-line text-soft">{c.approved_answer}</p></div>
                <Button look="quiet" aria-label={`Delete the answer to ${c.question}`} title="Delete" className="px-3 text-soft" onClick={() => remove(c)}><TrashIcon size={20} /></Button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={PencilSimpleLineIcon} title="You have not written any answers" action={<Link href={`/app/assistants/${assistant.id}`} className="btn btn-main">Test answers</Link>}>When an answer is wrong or missing, write the right one. It is listed here and used before your files.</Empty>
        )
      }
    </Loaded>
  );
}
