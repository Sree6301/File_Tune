"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AssistantContext } from "@/components/app/assistant-context";
import { Loaded, PageTitle } from "@/components/app/parts";
import { Tag } from "@/components/ui/notice";
import { useResource } from "@/lib/use-resource";
import { loadAssistant } from "@/lib/workspace";

const TABS = [["", "Test"], ["/files", "Files"], ["/corrections", "Your answers"], ["/publish", "Publish"], ["/settings", "Settings"]] as const;

export default function AssistantLayout({ children }: { children: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const path = usePathname();
  const assistant = useResource(() => loadAssistant(id), [id]);
  const base = `/app/assistants/${id}`;
  return (
    <Loaded resource={assistant}>
      {(data) => (
        <AssistantContext value={{ assistant: data, reload: assistant.reload }}>
          <PageTitle title={data.name}><span className="pb-2">{data.live ? <Tag kind="good">Live</Tag> : <Tag>Draft, only you can use it</Tag>}</span></PageTitle>
          <nav aria-label={data.name} className="mb-7 flex gap-7 overflow-x-auto border-b border-line [scrollbar-width:none]">
            {TABS.map(([suffix, label]) => {
              const active = path === base + suffix;
              return (
                <Link key={label} href={base + suffix} scroll={false} aria-current={active ? "page" : undefined} className="relative shrink-0 py-3 font-medium text-soft transition-colors hover:text-ink focus-visible:-outline-offset-2 aria-[current=page]:text-ink">
                  {label}
                  {active && <motion.span layoutId="assistant-tab" transition={{ type: "spring", bounce: 0.1, duration: 0.4 }} className="absolute inset-x-0 bottom-0 h-[3px] bg-leaf" />}
                </Link>
              );
            })}
          </nav>
          <div key={path} className="enter">{children}</div>
        </AssistantContext>
      )}
    </Loaded>
  );
}
