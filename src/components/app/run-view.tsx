"use client";

import { ArrowSquareOutIcon, CheckCircleIcon, CircleIcon, MinusCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BeforeAfter } from "@/components/app/before-after";
import { LossChart } from "@/components/app/loss-chart";
import { Facts, PageTitle } from "@/components/app/parts";
import { Stages, UseAsAssistant } from "@/components/app/training-parts";
import { Button, Spinner } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { useFeedback } from "@/components/ui/feedback";
import { Notice, Tag } from "@/components/ui/notice";
import { api, download, errorText } from "@/lib/api";
import { compact, duration, shortTime, fileSize, plural, shortModel } from "@/lib/format";
import { isActive, PLACE, setupPath } from "@/lib/training";
import type { Run } from "@/lib/types";

const POLL_MS = 15_000;
const COLAB = "https://colab.research.google.com/";

export function RunView({ initial }: { initial: Run }) {
  const [run, setRun] = useState(initial);
  const [lost, setLost] = useState(false);
  const active = isActive(run.status);

  useEffect(() => {
    if (!active) return;
    const check = () => api<{ run: Run }>(`/api/train/runs/${initial.id}`).then((r) => { setRun(r.run); setLost(false); }).catch(() => setLost(true));
    const timer = setInterval(check, POLL_MS);
    return () => clearInterval(timer);
  }, [active, initial.id]);

  return (
    <>
      <PageTitle title={run.name} sub={<>Trained {PLACE[run.target]}, from {shortModel(run.base_model)}</>} />
      <Stages at={run.status === "done" ? 5 : 4} />
      <div className="space-y-6">
        {lost && active && <Notice kind="warn" title="The connection was lost">The training itself continues. This page keeps trying.</Notice>}
        {run.note && <Notice kind="warn" title={run.note} />}
        {run.status === "failed" && <Failed run={run} />}
        {run.status === "waiting" && !run.live && <StartYourself run={run} />}
        <Progress run={run} />
        {run.live && run.live.points.length > 0 && <Metrics live={run.live} done={run.status === "done"} />}
        {run.report && <Outcome report={run.report} />}
        {run.status === "done" && <Checks run={run} onChange={setRun} />}
        {run.hub && <OnHub run={run} onChange={setRun} />}
        {run.report && <BeforeAfter samples={run.report.samples} />}
        {run.status === "done" && <Compare run={run} />}
        {!active && <UseAsAssistant datasetId={run.dataset_id} name={run.name} />}
        <Forget run={run} />
      </div>
    </>
  );
}

const OutLink = ({ href, children }: { href: string; children: ReactNode }) => <a className="link inline-flex items-center gap-1" href={href} target="_blank" rel="noopener">{children}<ArrowSquareOutIcon aria-hidden size={16} /></a>;
const KaggleLink = ({ run }: { run: Run }) => (run.kaggle_ref ? <OutLink href={`https://www.kaggle.com/code/${run.kaggle_ref}`}>Open it on Kaggle</OutLink> : null);

function useFile(run: Run) {
  const { toast } = useFeedback();
  return (kind: "notebook" | "python" | "compare") =>
    download(`/api/train/runs/${run.id}/file/${kind}`, `${run.name}${kind === "compare" ? "-compare" : ""}.${kind === "python" ? "py" : "ipynb"}`).catch((e: unknown) => toast(errorText(e)));
}

function Numbered({ steps }: { steps: [string, ReactNode][] }) {
  return <ol className="space-y-6">{steps.map(([title, body], i) => <li key={title} className="flex gap-4"><span className="title w-6 shrink-0 text-3xl text-leaf">{i + 1}</span><div className="min-w-0 flex-1"><p className="text-lg font-semibold">{title}</p><div className="mt-1 text-soft">{body}</div></div></li>)}</ol>;
}

function StartYourself({ run }: { run: Run }) {
  const get = useFile(run);
  const colab = run.target === "colab";
  return (
    <section className="panel p-6 sm:p-8">
      <h2 className="title mb-6 text-2xl">{colab ? "Start it in Google Colab" : "Start it on your computer"}</h2>
      {colab ? (
        <Numbered steps={[
          ["Download the notebook", <Button key="b" className="mt-2" onClick={() => get("notebook")}>Download {run.name}.ipynb</Button>],
          ["Open Colab and upload it", <>In Colab, choose File, then Upload notebook. <OutLink href={COLAB}>Open Google Colab</OutLink></>],
          ["Turn on the free GPU", "Choose Runtime, then Change runtime type, then T4 GPU."],
          ["Run every cell", "Choose Runtime, then Run all. It asks for your Hugging Face token once and does not save it. Keep the tab open until it finishes."],
        ]} />
      ) : (
        <Numbered steps={[
          ["Download the program", <Button key="b" className="mt-2" onClick={() => get("python")}>Download {run.name}.py</Button>],
          ["Install PyTorch", <>You need Python 3.10 or newer. An NVIDIA GPU makes this many times faster. <OutLink href="https://pytorch.org/get-started/locally/">Get the command for your computer</OutLink></>],
          ["Run it", <div key="c" className="mt-2"><CodeBlock code={`python ${run.name}.py`} /><p className="mt-2">It installs the other tools it needs and asks for your Hugging Face token once.</p></div>],
        ]} />
      )}
      <p className="mt-6 border-t border-line pt-5 text-soft">The file contains your training data, so do not share it. Progress appears on this page a minute after it starts.</p>
    </section>
  );
}

const PHASES: Record<string, string> = { loading: "Loading the model", testing: "Testing the original model", training: "Learning from your data", checking: "Testing your model", saving: "Saving", uploading: "Sending it to Hugging Face", done: "Finished" };

function Progress({ run }: { run: Run }) {
  const { live, status } = run;
  if (status === "failed" || (status === "waiting" && !live)) return null;
  const phase = live?.phase ?? "";
  const learning = phase === "training";
  const after = ["checking", "saving", "uploading", "done"].includes(phase);
  const list: [string, string, "done" | "now" | "later"][] = [
    ["Data and settings checked", plural(run.settings.rows, "example"), "done"],
    run.target === "kaggle" ? ["GPU on Kaggle", live ? live.device ?? "" : status === "queued" ? "Waiting for a free one" : "Starting", live || status === "running" ? "done" : "now"] : ["Notebook started", live?.device ?? "", live ? "done" : "now"],
    ["Model loaded and tested", live && !learning && !after ? PHASES[phase] ?? "" : "", learning || after ? "done" : live ? "now" : "later"],
    ["Trained on your data", learning ? `Step ${live!.step} of ${live!.steps}` : "", after ? "done" : learning ? "now" : "later"],
    ["Saved in your Hugging Face account", status === "collecting" ? "Moving it from Kaggle. This can take a few minutes" : after && status !== "done" ? PHASES[phase] ?? "" : run.hub ? run.repo : "", status === "done" ? "done" : after || status === "collecting" ? "now" : "later"],
  ];
  return (
    <section className="panel p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="title text-2xl" aria-live="polite">{status === "done" ? "Your model is ready" : live ? PHASES[phase] ?? "Working" : run.target === "kaggle" ? "Sent to Kaggle" : "Waiting to start"}</h2>
        <KaggleLink run={run} />
      </div>
      {learning && <progress className="mb-6" aria-label="Training progress" max={live!.steps || 1} value={live!.step} />}
      <ol className="space-y-3">
        {list.map(([title, detail, state]) => (
          <li key={title} className={`flex gap-3 ${state === "later" ? "text-soft" : ""}`}>
            {state === "done" ? <CheckCircleIcon aria-label="Done" size={24} weight="fill" className="shrink-0 text-leaf" /> : state === "now" ? <span className="grid size-6 shrink-0 place-items-center"><Spinner className="text-leaf" /></span> : <CircleIcon aria-label="Not yet" size={24} className="shrink-0 text-edge" />}
            <p className="min-w-0"><span className={state === "now" ? "font-semibold" : ""}>{title}</span>{detail && <span className="block text-[0.94rem] text-soft [overflow-wrap:anywhere]">{detail}</span>}</p>
          </li>
        ))}
      </ol>
      {status !== "done" && <p className="mt-5 border-t border-line pt-4 text-soft">{run.target === "kaggle" ? "You can close this page. The training runs on Kaggle." : "Keep the notebook or program open until it finishes."}</p>}
    </section>
  );
}

function Metrics({ live, done }: { live: NonNullable<Run["live"]>; done: boolean }) {
  return (
    <>
      <Facts items={[
        { label: "Step", value: live.step.toLocaleString("en-IN"), note: `of ${live.steps.toLocaleString("en-IN")}` },
        { label: "Loss", value: live.loss ?? "None", note: "Lower is better" },
        { label: "Rounds", value: live.epoch },
        done || live.seconds_left == null || live.phase !== "training" ? { label: "Time so far", value: shortTime(live.elapsed) } : { label: "Time left", value: shortTime(live.seconds_left), note: `${duration(live.elapsed)} so far` },
      ]} />
      <section className="panel p-6 sm:p-8"><h2 className="title mb-4 text-2xl">Loss while training</h2><LossChart points={live.points} steps={live.steps} /></section>
    </>
  );
}

function Outcome({ report: r }: { report: NonNullable<Run["report"]> }) {
  const { test_loss_before: before, test_loss_after: after } = r;
  return (
    <>
      {r.stopped_early && <Notice kind="warn" title="Training stopped before the end">The free session was running out, so the model was saved with what it had learned.</Notice>}
      {before == null || after == null ? <Notice kind="warn" title="Finished, but not tested on new questions">With fewer than 20 examples, all of them are used for learning. Read the answers below yourself.</Notice>
        : after < before ? <Notice kind="good" title="The model learned from your data">On {plural(r.test_rows, "example")} it had never seen, its loss fell from {before} to {after}.</Notice>
        : <Notice kind="warn" title="The model did not get better">On examples it had never seen, its loss went from {before} to {after}. Add more examples, or use an assistant.</Notice>}
    </>
  );
}

function Checks({ run, onChange }: { run: Run; onChange: (r: Run) => void }) {
  const { toast } = useFeedback();
  return (
    <section className="panel p-6 sm:p-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="title text-2xl">Checks</h2>
        <Button look="line" onClick={() => api<{ run: Run }>(`/api/train/runs/${run.id}/check`, "POST").then((r) => onChange(r.run)).catch((e: unknown) => toast(errorText(e)))}>Check again</Button>
      </div>
      <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
        {run.checks.map((c) => (
          <li key={c.id} className="flex gap-3">
            {c.ok === null ? <MinusCircleIcon aria-label="Not known" size={24} className="shrink-0 text-edge" /> : c.ok ? <CheckCircleIcon aria-label="Good" size={24} weight="fill" className="shrink-0 text-leaf" /> : <WarningCircleIcon aria-label="Look at this" size={24} weight="fill" className="shrink-0 text-stop" />}
            <p><span className="font-semibold">{c.label}</span><span className="block text-[0.94rem] text-soft">{c.detail}</span></p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OnHub({ run, onChange }: { run: Run; onChange: (r: Run) => void }) {
  const { confirm, toast } = useFeedback();
  const hub = run.hub!;
  async function share() {
    if (hub.private && !(await confirm({ title: "Make this model public?", text: "Anyone can then see and download it. Check that your data held nothing private, because a model can repeat what it learned.", action: "Make public" }))) return;
    try {
      onChange((await api<{ run: Run }>(`/api/train/runs/${run.id}/sharing`, "POST", { private: !hub.private })).run);
    } catch (e) {
      toast(errorText(e));
    }
  }
  const facts: [string, ReactNode][] = [
    ["Base model", hub.base_model || run.base_model], ["Method", run.report?.method_label ?? run.settings.method], ["Saved as", run.settings.export === "adapter" ? "Small adapter, used together with the base model" : "One complete model"],
    ["Licence", hub.license || "See the base model"], ["Downloads", compact(hub.downloads)], ["Likes", compact(hub.likes)],
  ];
  return (
    <section className="panel p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0"><h2 className="title text-2xl">On Hugging Face</h2><p className="mt-1 flex flex-wrap items-center gap-3"><OutLink href={hub.url}><span className="[overflow-wrap:anywhere]">{hub.repo}</span></OutLink><Tag kind={hub.private ? "plain" : "good"}>{hub.private ? "Private" : "Public"}</Tag></p></div>
        <Button look="line" onClick={share}>{hub.private ? "Make public" : "Make private"}</Button>
      </div>
      <dl className="mt-6 grid gap-x-8 gap-y-4 border-t border-line pt-5 sm:grid-cols-3">{facts.map(([k, v]) => <div key={k}><dt className="text-[0.94rem] text-soft">{k}</dt><dd className="font-semibold [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
      <details className="mt-6 border-t border-line pt-5">
        <summary className="font-semibold">{plural(hub.files.length, "file")}, {fileSize(hub.files.reduce((n, f) => n + f.bytes, 0))}</summary>
        <ul className="mt-3 space-y-1.5">{hub.files.map((f) => <li key={f.name} className="flex justify-between gap-4 font-mono text-sm"><span className="[overflow-wrap:anywhere]">{f.name}</span><span className="shrink-0 text-soft">{fileSize(f.bytes)}</span></li>)}</ul>
      </details>
    </section>
  );
}

function Compare({ run }: { run: Run }) {
  const get = useFile(run);
  return (
    <section className="panel flex flex-wrap items-center justify-between gap-4 p-6 sm:px-8">
      <div><h2 className="title text-2xl">Ask it your own questions</h2><p className="mt-1 max-w-[56ch] text-soft">This notebook loads your model and the original on a free GPU and answers the same questions with both.</p></div>
      <div className="flex flex-wrap gap-3"><Button onClick={() => get("compare")}>Download the notebook</Button><a className="btn btn-line" href={COLAB} target="_blank" rel="noopener">Open Google Colab</a></div>
    </section>
  );
}

function Failed({ run }: { run: Run }) {
  return (
    <>
      <Notice kind="bad" title="Training did not finish"><p>{run.error}</p><KaggleLink run={run} /></Notice>
      <Link href={setupPath(run.dataset_id, run.base_model)} className="btn btn-main">Change the setup and try again</Link>
    </>
  );
}

function Forget({ run }: { run: Run }) {
  const router = useRouter();
  const { confirm, toast } = useFeedback();
  async function remove() {
    const text = isActive(run.status) && run.target === "kaggle" ? "Kaveri stops following it. The notebook keeps running on Kaggle until you stop it there." : "It disappears from this list. A finished model stays in your Hugging Face account.";
    if (!(await confirm({ title: `Remove ${run.name} from Kaveri?`, text, action: "Remove" }))) return;
    try {
      await api(`/api/train/runs/${run.id}`, "DELETE");
      router.push("/app/training");
    } catch (e) {
      toast(errorText(e));
    }
  }
  return <Button look="quiet" className="-ml-2.5 text-soft" onClick={remove}>Remove from this list</Button>;
}
