"use client";

import { TrashIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { FileDrop, tooLarge } from "@/components/app/file-drop";
import { Loaded, PageTitle } from "@/components/app/parts";
import { ModelLine, Stages } from "@/components/app/training-parts";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Select, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText, saveBlob } from "@/lib/api";
import { plural, when } from "@/lib/format";
import { MIN_ROWS, saveDataset, setupPath } from "@/lib/training";
import type { Correction, Dataset } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

type Sources = { datasets: Dataset[]; written: number };
const load = async (): Promise<Sources> => {
  const [d, c] = await Promise.all([
    api<{ datasets: Dataset[] }>("/api/v3/datasets"),
    api<{ corrections: Correction[] }>("/api/ws/corrections?status=approved"),
  ]);
  return { datasets: d.datasets, written: c.corrections.length };
};

export default function ChooseDataPage() {
  return <Suspense><ChooseData /></Suspense>;
}

const useChosenModel = () => useSearchParams().get("model") ?? "";

function ChooseData() {
  const model = useChosenModel();
  const sources = useResource(load, []);
  return (
    <>
      <PageTitle title="Add your data" sub="Questions with the answers you want, or your own texts to learn a style from." />
      <Stages at={2} />
      <ModelLine model={model} />
      <div className="space-y-6">
        <Upload />
        <Loaded resource={sources} lines={2}>
          {(data) => (
            <div className="space-y-6">
              {data.written > 0 && <WrittenAnswers count={data.written} />}
              {data.datasets.length > 0 && <SavedData datasets={data.datasets} reload={sources.reload} />}
              <PublicData />
            </div>
          )}
        </Loaded>
      </div>
    </>
  );
}

const FORMATS = "CSV, Excel, JSON, JSONL, Parquet, XML, YAML, PDF, Word, HTML, text, ZIP and more. Column names can be anything. Up to 4 MB.";

function Upload() {
  const router = useRouter();
  const model = useChosenModel();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ title: string; text: string } | null>(null);

  async function add([file]: File[]) {
    if (!file) return;
    const size = tooLarge(file);
    if (size) return setProblem({ title: `${file.name} is too large`, text: size });
    setBusy(true);
    setProblem(null);
    try {
      router.push(setupPath(await saveDataset(file), model));
    } catch (e) {
      setProblem({ title: `${file.name} was not added`, text: errorText(e) });
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <FileDrop anyType title={busy ? "Reading your file" : "Choose a file or drop it here"} note={FORMATS} busy={busy} onFiles={add} />
      {problem && <Notice kind="bad" title={problem.title}>{problem.text}</Notice>}
      <button type="button" className="link" onClick={() => saveBlob(new Blob(["question,answer\n"], { type: "text/csv" }), "training-example.csv")}>Download an empty example file</button>
    </div>
  );
}

function WrittenAnswers({ count }: { count: number }) {
  const router = useRouter();
  const model = useChosenModel();
  const { toast } = useFeedback();
  const enough = count >= MIN_ROWS;
  return (
    <section className="panel flex flex-wrap items-center justify-between gap-4 p-6">
      <div><h2 className="title text-2xl">Answers you wrote</h2><p className="mt-1 text-soft">{plural(count, "answer")} from your assistants.{!enough && ` Training needs at least ${MIN_ROWS}.`}</p></div>
      {enough && <Button look="line" onClick={async () => {
        try {
          router.push(setupPath((await api<{ dataset_id: string }>("/api/ws/corrections/export-dataset", "POST", {})).dataset_id, model));
        } catch (e) {
          toast(errorText(e));
        }
      }}>Use these</Button>}
    </section>
  );
}

function SavedData({ datasets, reload }: { datasets: Dataset[]; reload: () => Promise<void> }) {
  const model = useChosenModel();
  const { confirm, toast } = useFeedback();
  async function remove(d: Dataset) {
    if (!(await confirm({ title: `Delete ${d.name}?`, text: "The data is removed from Kaveri. Models you already trained with it stay.", action: "Delete data" }))) return;
    try {
      await api(`/api/v3/datasets/${d.id}`, "DELETE");
      await reload();
    } catch (e) {
      toast(errorText(e));
    }
  }
  return (
    <section>
      <h2 className="title mb-3 text-2xl">Data you added before</h2>
      <ul className="panel divide-y divide-line">
        {datasets.map((d) => (
          <li key={d.id} className="flex items-center gap-3 py-3 pr-3 pl-5">
            <div className="min-w-0 flex-1"><p className="font-semibold [overflow-wrap:anywhere]">{d.name}</p><p className="text-[0.94rem] text-soft">{plural(d.row_count, "row")}. Added {when(d.created_at)}.</p></div>
            <Link href={setupPath(d.id, model)} className="btn btn-line">Use</Link>
            <Button look="quiet" className="px-3 text-soft" aria-label={`Delete ${d.name}`} title="Delete" onClick={() => remove(d)}><TrashIcon size={20} /></Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Found = { id?: string; ref?: string; title?: string; downloads?: number; totalBytes?: number };

function PublicData() {
  const router = useRouter();
  const model = useChosenModel();
  const { toast } = useFeedback();
  const [source, setSource] = useState("hf");
  const [found, setFound] = useState<Found[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    if (!q) return setError("Write what you are looking for.");
    setBusy(true);
    setError("");
    try {
      setFound((await api<{ datasets: Found[] }>(`/api/v3/datasets/${source}/search?q=${encodeURIComponent(q)}`)).datasets);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function bring(ref: string) {
    try {
      router.push(setupPath((await api<{ dataset: Dataset }>(`/api/v3/datasets/${source}/import`, "POST", { dataset_ref: ref })).dataset.id, model));
    } catch (e) {
      toast(errorText(e));
    }
  }

  return (
    <section className="panel p-6 sm:p-8">
      <h2 className="title text-2xl">Find public data</h2>
      <p className="mt-1 text-soft">Check the licence before you use public data for business. From Hugging Face, the first 1,000 rows are used.</p>
      <form onSubmit={search} noValidate className="mt-5 flex flex-wrap items-start gap-3">
        <TextField label="Search words" name="q" maxLength={100} placeholder="customer support" error={error} className="min-w-56 flex-1" />
        <Select label="Where" value={source} onChange={(e) => { setSource(e.target.value); setFound(null); }}>
          <option value="hf">Hugging Face</option>
          <option value="kaggle">Kaggle</option>
        </Select>
        <Button type="submit" look="line" busy={busy} className="mt-[33px]">Search</Button>
      </form>
      <div aria-live="polite">
        {found && !found.length && <p className="mt-5 text-soft">Nothing was found. Try other words.</p>}
        {found && found.length > 0 && (
          <ul className="mt-5 divide-y divide-line border-t border-line">
            {found.map((d) => {
              const ref = d.id ?? d.ref ?? "";
              return (
                <li key={ref} className="flex items-center gap-4 py-3">
                  <div className="min-w-0 flex-1"><p className="font-semibold [overflow-wrap:anywhere]">{d.title || ref}</p><p className="text-[0.94rem] text-soft">{d.downloads != null ? plural(d.downloads, "download") : d.totalBytes ? `${(d.totalBytes / 1_048_576).toFixed(1)} MB` : ref}</p></div>
                  <Button look="line" onClick={() => bring(ref)}>Use</Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
