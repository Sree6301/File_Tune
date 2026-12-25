"use client";

import { FileTextIcon, TrashIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Tag } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { plural, when } from "@/lib/format";
import type { Doc } from "@/lib/types";

export function FileList({ files, onChange, showUse = false }: { files: Doc[]; onChange: () => void; showUse?: boolean }) {
  const { confirm, toast } = useFeedback();

  async function remove(file: Doc) {
    if (!(await confirm({ title: `Delete ${file.name}?`, text: "Assistants stop using this file at once. This cannot be undone.", action: "Delete file" }))) return;
    try {
      await api(`/api/ws/kb/${file.kb_id}/documents/${file.id}`, "DELETE");
      toast("File deleted.");
      onChange();
    } catch (e) {
      toast(errorText(e));
    }
  }

  const describe = (f: Doc) => {
    if (f.status === "failed") return f.error || "No readable text was found.";
    const use = f.assistants?.length ? `Used by ${f.assistants.map((a) => a.name).join(", ")}. ` : "Not used by any assistant. ";
    return `${showUse ? use : ""}Added ${when(f.created_at)}.${f.pii_redacted ? ` ${plural(f.pii_redacted, "personal detail")} masked.` : ""}`;
  };

  return (
    <ul className="panel divide-y divide-line">
      {files.map((file) => (
        <li key={file.id} className="flex items-center gap-4 py-3.5 pr-3 pl-5">
          <FileTextIcon aria-hidden size={26} className="shrink-0 text-leaf" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold [overflow-wrap:anywhere]">{file.name}</p>
            <p className="text-[0.94rem] text-soft">{describe(file)}</p>
          </div>
          {file.status === "failed" ? <Tag kind="bad">Could not read</Tag> : file.status !== "indexed" && <Tag>Reading</Tag>}
          <Button look="quiet" aria-label={`Delete ${file.name}`} title="Delete" className="px-3 text-soft" onClick={() => remove(file)}><TrashIcon size={20} /></Button>
        </li>
      ))}
    </ul>
  );
}
