"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { DataCheck } from "@/components/app/data-check";
import { Loaded, PageTitle } from "@/components/app/parts";
import { InstallTools, ModelLine, Stages, UseAsAssistant } from "@/components/app/training-parts";
import { Button, Spinner } from "@/components/ui/button";
import { Select, TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { duration, nameFromFile } from "@/lib/format";
import { BITS_FOR, loadComputer, loadVault, MIN_ROWS, slug, suggestedRounds } from "@/lib/training";
import type { Bits, DatasetPreview, KaggleUsage, LocalStatus, Method, Preset, Run, Target, TrainPlan, Vault } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

type Setup = { data: DatasetPreview; problem: string; pc: LocalStatus; vault: Vault; usage: KaggleUsage };
const NO_USAGE: KaggleUsage = { connected: false, available: false };

async function load(id: string): Promise<Setup> {
  const [preview, pc, vault, usage] = await Promise.all([
    api<DatasetPreview>(`/api/v3/datasets/${id}/preview?limit=3`), loadComputer(), loadVault(), api<KaggleUsage>("/api/train/kaggle-usage").catch(() => NO_USAGE),
  ]);
  if (preview.dataset.status === "cleaned") return { data: preview, problem: "", pc, vault, usage };
  try {
    return { data: await api<DatasetPreview>(`/api/v3/datasets/${id}/validate-clean`, "POST"), problem: "", pc, vault, usage };
  } catch (e) {
    return { data: preview, problem: errorText(e), pc, vault, usage }; // the user can still choose other columns
  }
}

export default function SetupPage() {
  return <Suspense><SetupScreen /></Suspense>;
}

function SetupScreen() {
  const { id } = useParams<{ id: string }>();
  const model = useSearchParams().get("model") ?? "";
  const setup = useResource(() => load(id), [id]);
  return (
    <>
      <PageTitle title="Set up training" />
      <Stages at={3} />
      <ModelLine model={model} />
      <Loaded resource={setup}>{(s) => <SetupForm id={id} model={model} {...s} recheck={setup.reload} />}</Loaded>
    </>
  );
}

const PRESETS: [Preset, string, string, string][] = [
  ["fast", "Fast", "1 round", "A first try. See quickly whether your data works."],
  ["balanced", "Balanced", "3 rounds", "Right for most data. Start here."],
  ["quality", "Quality", "5 rounds", "Learns more detail and takes the longest."],
];
const METHODS: [Method, string, string][] = [
  ["qlora", "QLoRA", "Recommended. Compresses the model while it learns, so larger ones fit a free GPU."],
  ["lora", "LoRA", "Keeps the model uncompressed. A little more exact, and needs more memory."],
  ["dora", "DoRA", "Can learn finer detail than LoRA. About a third slower."],
  ["full", "Full training", "Changes the whole model. Only for models under about 1 billion parameters."],
];
const BITS: [Bits, string][] = [["4bit", "4-bit (NF4)"], ["8bit", "8-bit"], ["16bit", "16-bit, no compression"]];

type Choices = { preset: Preset; method: Method; quantization: Bits; export: "merged" | "adapter"; target: Target; private: boolean };
const START: Choices = { preset: "balanced", method: "qlora", quantization: "4bit", export: "merged", target: "kaggle", private: true };

function SetupForm({ id, model, data, problem, pc, vault, usage, recheck }: Setup & { id: string; model: string; recheck: () => Promise<void> }) {
  const { dataset } = data;
  const enough = !problem && dataset.row_count >= MIN_ROWS;
  return (
    <div className="space-y-6">
      <DataCheck data={data} problem={problem} onChanged={recheck} />
      {enough && (model ? <Options key={dataset.row_count} id={id} model={model} data={data} pc={pc} vault={vault} usage={usage} recheck={recheck} /> : (
        <Notice kind="info" title="Choose a model first"><Link href="/app/training/new" className="btn btn-main mt-3">Choose a base model</Link></Notice>
      ))}
      {!problem && <UseAsAssistant datasetId={id} name={nameFromFile(dataset.name)} main={!enough} />}
    </div>
  );
}

function Options({ id, model, data, pc, vault, usage, recheck }: Omit<Setup, "problem"> & { id: string; model: string; recheck: () => Promise<void> }) {
  const router = useRouter();
  const [c, setC] = useState<Choices>(START);
  const set = (change: Partial<Choices>) => setC((old) => ({ ...old, ...change }));
  const [name, setName] = useState(() => slug(nameFromFile(data.dataset.name)));
  const [developer, setDeveloper] = useState("");
  const [questions, setQuestions] = useState("");
  const [error, setError] = useState("");
  const { plan, planError, planning } = usePlan({ ...c, base_model: model, dataset_id: id });

  async function start() {
    setError("");
    try {
      const { run } = await api<{ run: Run }>("/api/train/runs", "POST", {
        ...c, base_model: model, dataset_id: id, name: name.trim(), developer: developer.trim(), questions: questions.split("\n").map((q) => q.trim()).filter(Boolean).slice(0, 5),
      });
      router.push(`/app/training/${run.id}`);
    } catch (e) {
      setError(errorText(e));
    }
  }
  const blocked = !plan || (c.target !== "computer" && !plan.estimate.fits);

  return (
    <>
      <Section title="How long should it learn?">
        <div className="grid gap-3 md:grid-cols-3">
          {PRESETS.map(([value, title, rounds, text]) => <Option key={value} group="preset" value={value} chosen={c.preset} onChoose={(preset) => set({ preset })} title={title} side={rounds}>{text}</Option>)}
        </div>
      </Section>

      <Section title="How should it learn?">
        <div className="grid gap-3 md:grid-cols-2">
          {METHODS.map(([value, title, text]) => (
            <Option key={value} group="method" value={value} chosen={c.method} title={title} onChoose={(method) => set({ method, quantization: BITS_FOR[method].includes(c.quantization) ? c.quantization : BITS_FOR[method][0]!, export: method === "full" ? "merged" : c.export })}>{text}</Option>
          ))}
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Select label="Compression while learning" value={c.quantization} onChange={(e) => set({ quantization: e.target.value as Bits })} disabled={BITS_FOR[c.method].length < 2} hint={BITS_FOR[c.method].length < 2 ? "This method works without compression." : "4-bit needs the least memory."}>
            {BITS.filter(([b]) => BITS_FOR[c.method].includes(b)).map(([b, label]) => <option key={b} value={b}>{label}</option>)}
          </Select>
          <Select label="What to save" value={c.export} disabled={c.method === "full"} onChange={(e) => set({ export: e.target.value as Choices["export"] })} hint={c.export === "merged" ? "One complete model.safetensors that works on its own." : "A small file that needs the base model next to it."}>
            <option value="merged">Complete model</option><option value="adapter">Small adapter only</option>
          </Select>
        </div>
      </Section>

      <Section title="Name it">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Model name" value={name} maxLength={96} onChange={(e) => setName(e.target.value)} hint={<>Saved as <span className="[overflow-wrap:anywhere]">huggingface.co/{vault.huggingface.username}/{name.trim() || "name"}</span></>} />
          <TextField label="Your name or company (optional)" value={developer} maxLength={80} onChange={(e) => setDeveloper(e.target.value)} hint="Shown on the page of the model." />
        </div>
        <TextArea className="mt-5" label="Questions to test it with (optional)" value={questions} maxLength={2600} onChange={(e) => setQuestions(e.target.value)} hint="Up to 5, one on each line. You see the answers before and after training." />
        <label className="mt-5 flex items-center gap-3"><input type="checkbox" checked={c.private} onChange={(e) => set({ private: e.target.checked })} className="size-5" />Keep the model private</label>
      </Section>

      <Section title="Where should it run?">
        <div className="grid gap-3 md:grid-cols-3">
          <Option group="target" value="kaggle" chosen={c.target} onChoose={(target) => set({ target })} title="Kaggle" side="Free">Starts by itself in your account. You can close Kaveri.</Option>
          <Option group="target" value="colab" chosen={c.target} onChoose={(target) => set({ target })} title="Google Colab" side="Free">You download a notebook and run it there. The tab must stay open.</Option>
          <Option group="target" value="computer" chosen={c.target} onChoose={(target) => set({ target })} title="My own computer">You download a program. Best with an NVIDIA graphics card.</Option>
        </div>
        {c.target === "kaggle" && <KaggleHours usage={usage} />}
      </Section>
      {c.target === "computer" && pc.local && <OnThisComputer pc={pc} recheck={recheck} id={id} name={name} rows={data.dataset.row_count} />}

      <section className="panel p-6 sm:p-8" aria-live="polite">
        <h2 className="title text-2xl">Ready to train {planning && <Spinner className="ml-2 text-leaf" />}</h2>
        {plan && (
          <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-4 lg:grid-cols-4">
            <Fact label="GPU memory" value={`${plan.estimate.memory_gb} GB`} note={c.target === "computer" ? "Your card needs this much" : `of ${plan.estimate.card_gb} GB on a free T4`} />
            <Fact label="Time" value={`About ${duration(plan.estimate.hours * 3600)}`} note={c.target === "computer" ? "On a T4. Yours will differ" : "Without the wait for a GPU"} />
            <Fact label="Examples" value={plan.rows_used.toLocaleString("en-IN")} note={`${plan.estimate.effective_batch} in each step`} />
            <Fact label="Cost" value="₹0" note={c.target === "computer" ? "Your own electricity" : "Uses free GPU hours"} />
          </dl>
        )}
        {plan?.warnings.map((w) => <Notice key={w} kind="warn" className="mt-4" title={w} />)}
        {planError && <Notice kind="bad" className="mt-4" title="This cannot be trained yet">{planError}</Notice>}
        {error && <Notice kind="bad" className="mt-4" title="Training did not start">{error}</Notice>}
        <Button className="mt-6 min-h-[52px] px-7 text-lg" disabled={blocked} onClick={start}>{c.target === "kaggle" ? "Start on Kaggle" : c.target === "colab" ? "Make the Colab notebook" : "Make the program"}</Button>
      </section>
    </>
  );
}

const PLAN_DELAY_MS = 400;

/** Asks the server for memory and time whenever a choice changes. Older replies are ignored. */
function usePlan(body: Choices & { base_model: string; dataset_id: string }) {
  const [state, setState] = useState<{ plan: TrainPlan | null; planError: string; planning: boolean }>({ plan: null, planError: "", planning: true });
  const turn = useRef(0);
  const key = JSON.stringify(body);
  useEffect(() => {
    const mine = ++turn.current;
    setState((s) => ({ ...s, planning: true }));
    const timer = setTimeout(async () => {
      try {
        const plan = await api<TrainPlan>("/api/train/plan", "POST", JSON.parse(key) as object);
        if (mine === turn.current) setState({ plan, planError: "", planning: false });
      } catch (e) {
        if (mine === turn.current) setState({ plan: null, planError: errorText(e), planning: false });
      }
    }, PLAN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [key]);
  return state;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="panel p-6 sm:p-8"><h2 className="title mb-5 text-2xl">{title}</h2>{children}</section>;
}

function Option<T extends string>({ group, value, chosen, onChoose, title, side, children }: { group: string; value: T; chosen: string; onChoose: (v: T) => void; title: string; side?: string; children: ReactNode }) {
  return (
    <label className="flex gap-3 rounded-md border border-edge p-4 transition-colors hover:border-ink has-checked:border-leaf has-checked:bg-leaf-tint has-focus-visible:outline-[2.5px] has-focus-visible:outline-offset-3 has-focus-visible:outline-leaf">
      <input type="radio" name={group} value={value} checked={chosen === value} onChange={() => onChoose(value)} className="mt-1 size-4.5 shrink-0 focus-visible:outline-none" />
      <span className="flex-1"><span className="flex flex-wrap justify-between gap-x-3 font-semibold">{title}{side && <span className="font-normal whitespace-nowrap text-soft">{side}</span>}</span><span className="mt-0.5 block text-[0.94rem] text-soft">{children}</span></span>
    </label>
  );
}

const Fact = ({ label, value, note }: { label: string; value: string; note: string }) => <div><dt className="text-soft">{label}</dt><dd><span className="title block text-2xl">{value}</span><span className="text-[0.94rem] text-soft">{note}</span></dd></div>;

function KaggleHours({ usage }: { usage: KaggleUsage }) {
  if (!usage.available) return <p className="mt-5 text-soft">Kaggle did not say how many GPU hours you have left. You can see it on kaggle.com under Settings.</p>;
  const reset = usage.resets_at ? new Date(usage.resets_at) : null;
  return (
    <div className="mt-6 border-t border-line pt-5">
      <p className="mb-2 flex flex-wrap justify-between gap-x-4 tabular-nums"><span><strong>{usage.left_hours} of {usage.total_hours}</strong> free GPU hours left this week</span><span className="text-soft">{usage.username}{reset && !Number.isNaN(reset.getTime()) && `, new hours ${reset.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}`}</span></p>
      <progress aria-label="Kaggle GPU hours used" max={usage.total_hours} value={usage.used_hours} />
    </div>
  );
}

function OnThisComputer({ pc, recheck, id, name, rows }: { pc: Extract<LocalStatus, { local: true }>; recheck: () => Promise<void>; id: string; name: string; rows: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [chosen, setChosen] = useState("");
  const fitting = pc.trainable.filter((m) => pc.ram_free_gb >= m.need_gb);
  const model = fitting.some((m) => m.id === chosen) ? chosen : fitting[0]?.id ?? "";
  async function start() {
    setError("");
    try {
      router.push(`/app/training/${(await api<{ run: { id: string } }>("/api/local/train", "POST", { dataset_id: id, base_model: model, name: name.trim(), epochs: suggestedRounds(rows) })).run.id}`);
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <section className="panel space-y-5 p-6 sm:p-8">
      <div><h2 className="title text-2xl">No graphics card? Train a very small model here</h2><p className="mt-1 text-soft">Kaveri runs it on this computer&apos;s processor and shows the progress. 100 rows can take 10 to 20 minutes.</p></div>
      {!pc.trainer.ready ? (
        <><p>Training tools are needed first. They take about 1 GB in their own folder and change nothing else.</p><InstallTools initial={pc.trainer} onReady={recheck} /></>
      ) : (
        <>
          <Select label="Small model" value={model} onChange={(e) => setChosen(e.target.value)} hint={`${pc.ram_free_gb} GB of ${pc.ram_total_gb} GB memory is free. The model is downloaded once.`}>
            {!model && <option value="">None fits right now</option>}
            {pc.trainable.map((m) => <option key={m.id} value={m.id} disabled={pc.ram_free_gb < m.need_gb}>{m.label}{pc.ram_free_gb < m.need_gb ? `, needs ${m.need_gb} GB free` : ""}</option>)}
          </Select>
          {error && <Notice kind="bad" title="Training did not start">{error}</Notice>}
          {model ? <Button look="line" onClick={start}>Train it here</Button> : <Notice kind="warn" title="Not enough free memory">Close other programs, then check again.<Button look="line" className="mt-3 flex" onClick={recheck}>Check again</Button></Notice>}
        </>
      )}
    </section>
  );
}
