"use client";

import { ChatsIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useState } from "react";
import { AssistantRows } from "@/components/app/assistant-rows";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { useResource } from "@/lib/use-resource";
import { loadAssistants } from "@/lib/workspace";

const SEARCH_FROM = 6;

export default function AssistantsScreen() {
  const list = useResource(loadAssistants, []);
  const [query, setQuery] = useState("");
  const add = <Link href="/app/assistants/new" className="btn btn-main">New assistant</Link>;
  return (
    <>
      <PageTitle title="Assistants" sub="Each one answers from the files you give it.">{Boolean(list.data?.length) && add}</PageTitle>
      <Loaded resource={list}>
        {(all) => {
          if (!all.length) return <Empty icon={ChatsIcon} title="No assistants yet" action={add}>Add a file to make your first one. It stays private until you publish it.</Empty>;
          const found = all.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase()));
          return (
            <div className="space-y-4">
              {all.length >= SEARCH_FROM && <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search assistants" placeholder="Search assistants" className="field" />}
              {found.length ? <AssistantRows assistants={found} /> : <p className="panel p-6 text-soft">No assistant has this name.</p>}
            </div>
          );
        }}
      </Loaded>
    </>
  );
}
