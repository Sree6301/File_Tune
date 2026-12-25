"use client";

import Link from "next/link";
import { AddContent } from "@/components/app/add-content";
import { useAssistant } from "@/components/app/assistant-context";
import { FileList } from "@/components/app/file-list";

export default function FilesScreen() {
  const { assistant, reload } = useAssistant();
  return (
    <div className="space-y-8">
      <AddContent getKb={async () => assistant.kb_id} onAdded={reload} />
      {assistant.files.length > 0 && (
        <section>
          <h2 className="title mb-4 text-2xl">Files it reads</h2>
          <FileList files={assistant.files} onChange={reload} />
          <p className="mt-3 text-[0.94rem] text-soft">To update a file, add the new version with the same name.</p>
        </section>
      )}
      {assistant.ready > 0 && <Link href={`/app/assistants/${assistant.id}`} className="btn btn-main">Test the answers</Link>}
    </div>
  );
}
