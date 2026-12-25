import { CaretRightIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { Tag } from "@/components/ui/notice";
import { plural } from "@/lib/format";
import type { AssistantView } from "@/lib/types";

export function AssistantRows({ assistants }: { assistants: AssistantView[] }) {
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {assistants.map((a) => (
        <li key={a.id}>
          <Link href={`/app/assistants/${a.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-leaf-tint/50 focus-visible:-outline-offset-2 sm:px-6">
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold [overflow-wrap:anywhere]">{a.name}</span>
              <span className="block text-soft">{a.failed ? `${plural(a.failed, "file")} could not be read` : a.files.length ? plural(a.ready, "file") : "No files yet"}</span>
            </span>
            {a.live ? <Tag kind="good">Live</Tag> : <Tag>Draft</Tag>}
            <CaretRightIcon aria-hidden size={18} className="text-soft transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
