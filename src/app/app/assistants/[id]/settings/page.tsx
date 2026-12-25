"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAssistant } from "@/components/app/assistant-context";
import { Loaded } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Select, TextField } from "@/components/ui/field";
import { api, errorText } from "@/lib/api";
import type { Model } from "@/lib/types";
import { useResource } from "@/lib/use-resource";
import { BUILTIN_MODEL, deleteAssistant } from "@/lib/workspace";

const readTools = (raw: string): string[] => {
  try {
    return JSON.parse(raw || "[]") as string[];
  } catch {
    return [];
  }
};

export default function SettingsScreen() {
  const models = useResource(async () => (await api<{ models: Model[] }>("/api/ws/models")).models.filter((m) => m.id !== BUILTIN_MODEL), []);
  return <Loaded resource={models}>{(list) => <SettingsForm models={list} />}</Loaded>;
}

function SettingsForm({ models }: { models: Model[] }) {
  const router = useRouter();
  const { assistant, reload } = useAssistant();
  const { confirm, toast } = useFeedback();
  const current = assistant.model && assistant.model !== BUILTIN_MODEL ? assistant.model : "";
  const [name, setName] = useState(assistant.name);
  const [model, setModel] = useState(current);
  const options = current && !models.some((m) => m.id === current) ? [{ id: current, label: `${current} (not available now)`, provider: "" }, ...models] : models;

  async function save() {
    if (!name.trim()) return toast("Write a name first.");
    const { description, instructions, kb_id, language, style, tools } = assistant;
    try {
      await api(`/api/ws/assistants/${assistant.id}`, "PUT", { name: name.trim(), description, instructions, model: model || BUILTIN_MODEL, kb_id, language, style, tools: readTools(tools) });
      await reload();
      toast("Saved.");
    } catch (e) {
      toast(errorText(e));
    }
  }

  async function remove() {
    if (!(await confirm({ title: `Delete ${assistant.name}?`, text: "The chat on your website stops at once, and its files and question history are removed. This cannot be undone.", action: "Delete assistant" }))) return;
    try {
      await deleteAssistant(assistant);
      toast("Assistant deleted.");
      router.replace("/app/assistants");
    } catch (e) {
      toast(errorText(e));
    }
  }

  return (
    <div className="space-y-6">
      <section className="panel space-y-6 p-6 sm:p-8">
        <TextField label="Name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <fieldset className="space-y-4">
          <legend className="mb-3 font-semibold">How it answers</legend>
          <label className="flex gap-3">
            <input type="radio" name="how" checked={!model} onChange={() => setModel("")} className="mt-1 size-5 shrink-0" />
            <span>With the exact words from your files<span className="block text-soft">Instant, and nothing can be made up.</span></span>
          </label>
          <label className={`flex gap-3 ${options.length ? "" : "cursor-default!"}`}>
            <input type="radio" name="how" checked={Boolean(model)} disabled={!options.length} onChange={() => setModel(options[0]?.id ?? "")} className="mt-1 size-5 shrink-0" />
            <span>In full sentences written by a language model<span className="block text-soft">{options.length ? "Slower. If the sentence contains a number that is not in your files, the exact line is used instead." : <>Needs a language model. <Link className="link" href="/app/settings#connections">Connect one in Settings</Link>.</>}</span></span>
          </label>
        </fieldset>
        {model && <Select label="Language model" value={model} onChange={(e) => setModel(e.target.value)}>{options.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</Select>}
        <Button onClick={save}>Save changes</Button>
      </section>
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-6 sm:px-8">
        <div><h2 className="title text-2xl">Delete assistant</h2><p className="mt-1 text-soft">Removes the assistant, its files and its website chat.</p></div>
        <Button look="stop" onClick={remove}>Delete assistant</Button>
      </section>
    </div>
  );
}
