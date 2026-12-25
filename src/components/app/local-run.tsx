"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BeforeAfter } from "@/components/app/before-after";
import { Facts, Loaded, PageTitle } from "@/components/app/parts";
import { Stages, UseAsAssistant } from "@/components/app/training-parts";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Notice } from "@/components/ui/notice";
import { api, download, errorText } from "@/lib/api";
import { minutes, plural, shortModel } from "@/lib/format";
import { isActive } from "@/lib/training";
import type { LocalReport, LocalRun } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

const POLL_MS = 2_000;
const read = async (id: string) => (await api<{ run: LocalRun }>(`/api/local/train/${id}`)).run;

/** A training that Kaveri itself runs on this computer, without Kaggle or Colab. */
export function LocalRunView({ id }: { id: string }) {
  const first = useResource(() => read(id), [id]);
  const [latest, setLatest] = useState<LocalRun | null>(null);
  const run = latest ?? first.data;
  const active = run !== null && isActive(run.status);
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => void read(id).then(setLatest).catch(() => {}), POLL_MS); // the next check may succeed
    return () => clearInterval(timer);
  }, [active, id]);
  const refresh = useCallback(async () => setLatest(await read(id)), [id]);
  return (
    <Loaded resource={{ ...first, data: run }}>
      {(r) => (
        <>
          <PageTitle title={r.name} sub={`On this computer, from ${shortModel(r.base_model)}`} />
          <Stages at={r.status === "completed" ? 5 : 4} />
          <div className="space-y-6"><OnComputer run={r} refresh={refresh} /></div>
        </>
      )}
    </Loaded>
  );
}

function ModelDownload({ id, name }: { id: string; name: string }) {
  const { toast } = useFeedback();
  return <Button look="line" onClick={() => download(`/api/v3/models/${id}/download`, `${name}.zip`).catch((e: unknown) => toast(errorText(e)))}>Download model files</Button>;
}

const PHASE: Record<string, string> = {
  starting: "Starting", loading: "Loading the model", ready: "Testing the model before training", before: "Starting to learn",
  step: "Learning from your data", after: "Saving the model", saving: "Saving the model", report: "Preparing it for Ollama", gguf: "Finishing",
};

function OnComputer({ run, refresh }: { run: LocalRun; refresh: () => Promise<void> }) {
  const { confirm, toast } = useFeedback();
  const [stopping, setStopping] = useState(false);

  async function stop() {
    if (!(await confirm({ title: "Stop this training?", text: "The progress is lost. Your data stays.", action: "Stop training" }))) return;
    try {
      await api(`/api/local/train/${run.id}/stop`, "POST");
      setStopping(true);
    } catch (e) {
      toast(errorText(e));
    }
  }

  if (isActive(run.status)) {
    const left = run.seconds_left != null ? ` About ${minutes(run.seconds_left)} left.` : "";
    return (
      <section className="panel space-y-5 p-6 sm:p-8">
        <h2 aria-live="polite" className="title text-3xl">{PHASE[run.phase] ?? "Working"}</h2>
        <progress aria-label="Training progress" max={run.steps ?? 1} value={run.step ?? 0} />
        <p className="text-soft tabular-nums">{run.step ? `Step ${run.step} of ${run.steps}.${left}` : "The first time, the model is downloaded. That can take a few minutes."} Keep this computer on.</p>
        <Button look="stop" disabled={stopping} onClick={stop}>{stopping ? "Stopping" : "Stop training"}</Button>
      </section>
    );
  }
  if (run.status !== "completed" || !run.report) {
    return (
      <>
        {run.status === "stopped" ? <Notice kind="warn" title="You stopped this training">No model was saved.</Notice> : <Notice kind="bad" title="Training did not finish">{run.error}</Notice>}
        <Link href={`/app/training/data/${run.dataset_id}`} className="btn btn-main">Change the setup and try again</Link>
        <UseAsAssistant datasetId={run.dataset_id} name={run.name} />
      </>
    );
  }
  return (
    <>
      <Report report={run.report} />
      <section className="panel space-y-5 p-6 sm:p-8">
        <div><h2 className="title text-2xl">Use your model</h2><p className="mt-1 text-soft">{run.artifacts.ollama_name ? <>It is in Ollama as <strong className="text-ink">{run.artifacts.ollama_name}</strong>.</> : <>It is saved, but not in Ollama yet. {run.artifacts.ollama_error}</>}</p></div>
        <div className="flex flex-wrap gap-3">
          {run.artifacts.ollama_name ? (
            <Link className="btn btn-main" href={`/app/computer?model=${encodeURIComponent(run.artifacts.ollama_name)}`}>Chat with it</Link>
          ) : (
            <Button onClick={async () => {
              try {
                await api(`/api/local/train/${run.id}/ollama`, "POST");
                await refresh();
              } catch (e) {
                toast(errorText(e));
              }
            }}>Add to Ollama</Button>
          )}
          {run.artifacts.model_id && <ModelDownload id={run.artifacts.model_id} name={run.name} />}
        </div>
      </section>
      <UseAsAssistant datasetId={run.dataset_id} name={run.name} />
    </>
  );
}

const score = (v: number | null) => (v == null ? "None" : v.toFixed(2));

function Report({ report: r }: { report: LocalReport }) {
  const tested = r.test_loss_before != null && r.test_loss_after != null;
  const better = tested && r.test_loss_after! < r.test_loss_before!;
  return (
    <>
      {!tested ? <Notice kind="warn" title="Finished, but not tested on new questions">With fewer than 20 rows, all of them are used for learning. Check the answers yourself.</Notice>
        : better ? <Notice kind="good" title="The model learned from your data">It makes fewer mistakes on {plural(r.test_rows, "question")} it had never seen.</Notice>
        : <Notice kind="warn" title="The model did not get better">On questions it had never seen, it is no better than before. Add more rows, or use an assistant.</Notice>}
      <Facts items={[
        { label: "Mistake score before", value: score(r.test_loss_before), note: "On unseen questions" },
        { label: "Mistake score after", value: score(r.test_loss_after), note: "Lower is better" },
        { label: "Rows learned", value: r.train_rows, note: `${plural(r.epochs, "round")}, ${minutes(r.seconds)}` },
      ]} />
      <BeforeAfter samples={r.samples} />
    </>
  );
}
