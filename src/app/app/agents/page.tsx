"use client";

import { CaretRightIcon, ListChecksIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Select, TextArea, TextField } from "@/components/ui/field";
import { api, errorText } from "@/lib/api";
import type { Agent, Assistant, Model } from "@/lib/types";
import { useResource } from "@/lib/use-resource";
import { BUILTIN_MODEL } from "@/lib/workspace";

type Data = { agents: Agent[]; assistants: Assistant[]; models: Model[] };
const load = async (): Promise<Data> => {
  const [g, a, m] = await Promise.all([api<{ agents: Agent[] }>("/api/ws/agents"), api<{ assistants: Assistant[] }>("/api/ws/assistants"), api<{ models: Model[] }>("/api/ws/models")]);
  return { agents: g.agents, assistants: a.assistants.filter((x) => x.kb_id), models: m.models.filter((x) => x.id !== BUILTIN_MODEL) };
};

export default function AgentsScreen() {
  const data = useResource(load, []);
  return (
    <>
      <PageTitle title="Agents" sub="An agent does a writing task for you, using your files, a calculator and a language model." />
      <Loaded resource={data}>
        {({ agents, assistants, models }) => (
          <div className="space-y-8">
            {agents.length > 0 && (
              <ul className="panel divide-y divide-line overflow-hidden">
                {agents.map((a) => (
                  <li key={a.id}>
                    <Link href={`/app/agents/${a.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-leaf-tint/50 focus-visible:-outline-offset-2 sm:px-6">
                      <span className="min-w-0 flex-1"><span className="block text-lg font-semibold">{a.name}</span>{a.instructions && <span className="block truncate text-soft">{a.instructions}</span>}</span>
                      <CaretRightIcon aria-hidden size={18} className="text-soft transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {models.length ? <NewAgent assistants={assistants} models={models} /> : (
              <Empty icon={ListChecksIcon} title="Agents need a language model" action={<Link href="/app/settings#connections" className="btn btn-main">Connect a language model</Link>}>Connect an account with Anthropic, OpenAI or Hugging Face. You pay them directly for what you use.</Empty>
            )}
          </div>
        )}
      </Loaded>
    </>
  );
}

function NewAgent({ assistants, models }: Omit<Data, "agents">) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    if (!text("name")) return setError("Give the agent a name.");
    setBusy(true);
    setError("");
    try {
      const { agent } = await api<{ agent: Agent }>("/api/ws/agents", "POST", { name: text("name"), instructions: text("instructions"), kb_id: text("kb"), model: text("model"), tools: form.get("calculator") ? ["calculator"] : [] });
      router.push(`/app/agents/${agent.id}`);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={create} noValidate className="panel space-y-5 p-6 sm:p-8">
      <h2 className="title text-2xl">New agent</h2>
      <TextField label="Name" name="name" maxLength={80} placeholder="Reply writer" error={error} />
      <TextArea label="What should it always do?" name="instructions" maxLength={2000} placeholder="Reply politely in short sentences. Always mention our opening hours." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Files it may read" name="kb"><option value="">None</option>{assistants.map((a) => <option key={a.id} value={a.kb_id}>Files of {a.name}</option>)}</Select>
        <Select label="Language model" name="model">{models.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</Select>
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" name="calculator" defaultChecked className="size-5" />Allow the calculator</label>
      <Button type="submit" busy={busy}>Create agent</Button>
    </form>
  );
}
