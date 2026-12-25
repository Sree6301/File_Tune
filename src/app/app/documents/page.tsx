"use client";

import { FilesIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { FileList } from "@/components/app/file-list";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { api } from "@/lib/api";
import type { Doc } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

export default function DocumentsScreen() {
  const docs = useResource(async () => (await api<{ documents: Doc[] }>("/api/ws/documents")).documents, []);
  return (
    <>
      <PageTitle title="Files" sub="Everything your assistants read. Delete a file here and it is gone from every answer." />
      <Loaded resource={docs}>
        {(files) => files.length ? <FileList files={files} onChange={docs.reload} showUse /> : <Empty icon={FilesIcon} title="No files yet" action={<Link href="/app/assistants/new" className="btn btn-main">Add your first file</Link>}>Add a price list, menu or policy and Kaveri answers from it.</Empty>}
      </Loaded>
    </>
  );
}
