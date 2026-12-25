"use client";

import { DownloadSimpleIcon, HeartIcon, LockKeyIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { Loaded } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Notice, Tag } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { compact } from "@/lib/format";
import type { BaseModel } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

const SORTS = [["downloads", "Most downloaded"], ["likes", "Most liked"], ["trending", "Trending now"]] as const;
const isLink = (text: string) => /^(https?:\/\/)?(www\.)?(huggingface\.co|hf\.co)\//i.test(text);

type Props = { onChoose: (model: BaseModel) => void; short?: boolean };

/** The most used open models, a search over all of Hugging Face, and one model by its link. */
export function ModelPicker({ onChoose, short = false }: Props) {
  const [sort, setSort] = useState<string>("downloads");
  const [query, setQuery] = useState("");
  const [linked, setLinked] = useState<BaseModel | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useResource(async () => (await api<{ models: BaseModel[] }>(`/api/train/models?sort=${sort}&q=${encodeURIComponent(query)}`)).models, [sort, query]);

  async function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    setError("");
    setLinked(null);
    if (!isLink(text)) return setQuery(text);
    setBusy(true);
    try {
      setLinked((await api<{ model: BaseModel }>(`/api/train/model?ref=${encodeURIComponent(text)}`)).model);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={find} role="search" className="flex gap-3">
        <div className="relative min-w-0 flex-1">
          <MagnifyingGlassIcon aria-hidden size={20} className="absolute top-3.5 left-3.5 text-soft" />
          <input name="q" type="search" aria-label="Search models, or paste a Hugging Face link" placeholder="Search, or paste a Hugging Face link" maxLength={300} className="field pl-11"
            onChange={(e) => { if (!e.target.value) { setQuery(""); setLinked(null); setError(""); } }} />
        </div>
        <Button type="submit" look="line" busy={busy}>Find</Button>
      </form>
      {error && <Notice kind="bad" title="Model not found">{error}</Notice>}
      {linked ? (
        <>
          <ol className="panel overflow-hidden"><Row model={linked} onChoose={onChoose} /></ol>
          {linked.problem && <Notice kind="warn" title="This model cannot be trained here">{linked.problem}</Notice>}
        </>
      ) : (
        <>
          <div role="group" aria-label="Order" className="flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
            {SORTS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={sort === id} onClick={() => setSort(id)} className="-mb-px min-h-11 border-b-[3px] border-transparent font-medium text-soft hover:text-ink aria-pressed:border-leaf aria-pressed:text-ink">{label}</button>
            ))}
          </div>
          <Loaded resource={list} lines={6}>
            {(models) => models.length ? (
              <ol className="panel divide-y divide-line overflow-hidden">{(short ? models.slice(0, 8) : models).map((m, i) => <Row key={m.id} rank={i + 1} model={m} onChoose={onChoose} />)}</ol>
            ) : <p className="text-soft">No model that fits a free GPU matches &ldquo;{query}&rdquo;. Try a shorter word, or paste the link of the model.</p>}
          </Loaded>
        </>
      )}
    </div>
  );
}

const paramsText = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B` : `${Math.round(n / 1e6)}M`);

function Row({ model: m, rank, onChoose }: { model: BaseModel; rank?: number; onChoose: (m: BaseModel) => void }) {
  const [owner, name] = m.id.split("/");
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 sm:flex-nowrap">
      {rank && <span aria-hidden className="title w-7 shrink-0 text-2xl text-leaf tabular-nums max-sm:hidden">{rank}</span>}
      <div className="min-w-0 flex-1 max-sm:basis-full">
        <p className="text-lg font-semibold [overflow-wrap:anywhere]">{name}</p>
        <p className="flex flex-wrap items-center gap-x-3 text-[0.94rem] text-soft"><span>{owner}</span>{m.license && <span>{m.license}</span>}{m.gated && <span className="inline-flex items-center gap-1"><LockKeyIcon aria-hidden size={15} />Accept its terms first</span>}</p>
      </div>
      <dl className="flex shrink-0 items-center gap-4 text-[0.94rem] text-soft tabular-nums max-sm:flex-1">
        <div><dt className="sr-only">Size</dt><dd><Tag>{paramsText(m.params)}</Tag></dd></div>
        <div title={`${m.downloads.toLocaleString("en-IN")} downloads in 30 days`}><dt className="sr-only">Downloads in 30 days</dt><dd className="flex items-center gap-1.5 sm:w-18"><DownloadSimpleIcon aria-hidden size={18} />{compact(m.downloads)}</dd></div>
        <div title={`${m.likes.toLocaleString("en-IN")} likes`}><dt className="sr-only">Likes</dt><dd className="flex items-center gap-1.5 sm:w-16"><HeartIcon aria-hidden size={18} />{compact(m.likes)}</dd></div>
      </dl>
      <Button look="line" disabled={!m.trainable} aria-label={`Choose ${m.id}`} onClick={() => onChoose(m)}>Choose</Button>
    </li>
  );
}
