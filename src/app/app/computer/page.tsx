"use client";

import { DesktopTowerIcon } from "@phosphor-icons/react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AskBox } from "@/components/app/ask";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { Button, Spinner } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Select, TextField } from "@/components/ui/field";
import { Notice, Tag } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { plural } from "@/lib/format";
import { loadComputer } from "@/lib/training";
import type { LocalPull, LocalStatus } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

type Computer = Extract<LocalStatus, { local: true }>;
const POLL_MS = 1000;
const plainName = (name: string) => name.replace(/:latest$/, "");

export default function ComputerScreen() {
  const pc = useResource(loadComputer, []);
  return (
    <>
      <PageTitle title="This computer" sub="Models here work without the internet and keep chats private." />
      <Loaded resource={pc}>
        {(status) => status.local ? <Tools pc={status} reload={pc.reload} /> : <Empty icon={DesktopTowerIcon} title="Open Kaveri on your computer to use this">A website cannot start programs on your computer. When you run Kaveri yourself, this page can download models and chat in private.</Empty>}
      </Loaded>
    </>
  );
}

function Tools({ pc, reload }: { pc: Computer; reload: () => Promise<void> }) {
  const { toast } = useFeedback();
  const { ollama } = pc;
  const installed = ollama.models.map((m) => plainName(m.name));
  const missing = pc.suggested.filter((s) => !installed.includes(s.name));
  const [pulls, setPulls] = useState<LocalPull[]>(pc.pulls);
  const downloading = pulls.some((p) => p.state === "running");

  useEffect(() => {
    if (!downloading) return;
    const timer = setInterval(async () => {
      const now = await loadComputer();
      if (!now.local) return;
      setPulls(now.pulls);
      if (!now.pulls.some((p) => p.state === "running")) void reload();
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [downloading, reload]);

  const attempt = useCallback(async (work: () => Promise<unknown>) => {
    try {
      await work();
    } catch (e) {
      toast(errorText(e));
    }
  }, [toast]);
  const get = (model: string) => attempt(async () => {
    const { pull } = await api<{ pull: LocalPull }>("/api/local/ollama/pull", "POST", { model });
    setPulls((all) => [...all.filter((p) => p.model !== pull.model), pull]);
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("model") ?? "").trim();
    if (name) void get(name);
  };

  return (
    <div className="space-y-6">
      {ollama.models.length > 0 && <PrivateChat models={ollama.models} />}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="panel p-6 sm:p-8">
          <h2 className="title mb-3 text-2xl">What it has</h2>
          <dl className="divide-y divide-line">
            {[["Processor", `${pc.cpu}, ${plural(pc.cores, "thread")}`], ["Memory", `${pc.ram_free_gb} GB free of ${pc.ram_total_gb} GB`], ["Free disk space", `${pc.disk_free_gb} GB`], ["NVIDIA graphics card", pc.gpu || "None found"]].map(([k, v]) => <div key={k} className="py-3"><dt className="text-[0.94rem] text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        </section>
        <section className="panel space-y-5 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4"><h2 className="title text-2xl">Ollama</h2><Tag kind={ollama.running ? "good" : ollama.installed ? "warn" : "plain"}>{ollama.running ? "Running" : ollama.installed ? "Stopped" : "Not installed"}</Tag></div>
          {ollama.running ? (
            <>
              <p className="text-soft">Version {ollama.version}. {plural(ollama.models.length, "model")} installed.</p>
              <form onSubmit={submit} className="flex items-end gap-3"><TextField label="Download a model" name="model" autoComplete="off" placeholder="qwen2.5:0.5b" className="flex-1" /><Button type="submit" look="line">Download</Button></form>
            </>
          ) : ollama.installed ? (
            <><p>Ollama runs the models. It is installed but not running.</p><Button onClick={() => attempt(async () => { await api("/api/local/ollama/start", "POST"); await reload(); })}>Start Ollama</Button></>
          ) : (
            <><p>Ollama is a free program that runs models. Install it, then come back.</p><div className="flex flex-wrap gap-3"><a className="btn btn-main" href="https://ollama.com/download" target="_blank" rel="noopener">Get Ollama</a><Button look="line" onClick={reload}>Check again</Button></div></>
          )}
          <div aria-live="polite" className="space-y-3 empty:hidden">
            {pulls.filter((p) => p.state !== "cancelled").map((p) =>
              p.state === "running" ? (
                <div key={p.model} className="space-y-2 rounded-md border border-line p-4">
                  <div className="flex items-center justify-between gap-3"><p className="font-semibold">Downloading {p.model}</p><Button look="quiet" onClick={() => attempt(() => api("/api/local/ollama/pull/cancel", "POST", { model: p.model }))}>Cancel</Button></div>
                  <progress aria-label={`Downloading ${p.model}`} max={p.total_mb || 1} value={p.done_mb ?? 0} />
                  <p className="text-[0.94rem] text-soft tabular-nums">{p.total_mb ? `${p.done_mb} of ${p.total_mb} MB` : p.step}</p>
                </div>
              ) : p.state === "failed" ? <Notice key={p.model} kind="bad" title={`${p.model} was not downloaded`}>{p.error}</Notice> : <Notice key={p.model} kind="good" title={`${p.model} is ready`} />,
            )}
          </div>
        </section>
      </div>
      {ollama.running && missing.length > 0 && (
        <section>
          <h2 className="title mb-4 text-2xl">Good models to start with</h2>
          <ul className="panel divide-y divide-line">
            {missing.map((s) => <li key={s.name} className="flex items-center gap-4 px-5 py-4 sm:px-6"><div className="min-w-0 flex-1"><p className="font-semibold">{s.name}</p><p className="text-soft">{s.about} About {s.gb} GB.</p></div><Button look="line" onClick={() => get(s.name)}>Download</Button></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

type Message = { role: "user" | "assistant"; content: string };

function PrivateChat({ models }: { models: Computer["ollama"]["models"] }) {
  const [model, setModel] = useState(() => {
    const asked = new URLSearchParams(window.location.search).get("model");
    return models.find((m) => asked && [m.name, plainName(m.name)].includes(asked))?.name ?? models[0]?.name ?? "";
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(content: string) {
    const next: Message[] = [...messages, { role: "user", content }];
    setMessages(next);
    setBusy(true);
    setError("");
    try {
      const { reply } = await api<{ reply: string }>("/api/ws/chat", "POST", { model: `ollama:${model}`, messages: next });
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages(messages);
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel space-y-5 p-6 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="title text-2xl">Private chat</h2><p className="mt-1 text-soft">Answers come from the model, not from your files, and can be wrong.</p></div>
        <Select label="Model" value={model} disabled={busy} onChange={(e) => { setModel(e.target.value); setMessages([]); }}>{models.map((m) => <option key={m.name} value={m.name}>{plainName(m.name)}, {m.gb} GB</option>)}</Select>
      </div>
      <div aria-live="polite" className="flex flex-col items-start gap-3 empty:hidden">
        {messages.map((m, i) => <p key={i} className={`max-w-[85%] rounded-lg px-4 pt-2.5 pb-2 whitespace-pre-line [overflow-wrap:anywhere] ${m.role === "user" ? "ml-auto bg-leaf text-white" : "bg-mist"}`}>{m.content}</p>)}
        {busy && <p className="flex items-center gap-2 text-soft"><Spinner />Writing</p>}
      </div>
      {error && <Notice kind="bad" title="No answer came back">{error}</Notice>}
      <AskBox label="Write a message" busy={busy} onAsk={send} maxLength={4000} />
    </section>
  );
}
