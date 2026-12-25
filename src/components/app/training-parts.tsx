"use client";

import { CheckIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { loadComputer } from "@/lib/training";
import type { LocalTrainer } from "@/lib/types";

const STAGES = ["Model", "Data", "Setup", "Training", "Result"];

export function Stages({ at }: { at: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <ol className="mb-8 grid grid-cols-5 gap-2 text-[0.94rem] sm:gap-3 sm:text-base">
      {STAGES.map((name, i) => {
        const done = i + 1 < at;
        return (
          <li key={name} aria-current={i + 1 === at ? "step" : undefined} className="border-t-[3px] border-line pt-2 text-soft aria-[current=step]:border-leaf aria-[current=step]:font-semibold aria-[current=step]:text-ink data-done:border-leaf" data-done={done || undefined}>
            <span className="flex items-center gap-1.5">{name}{done && <CheckIcon aria-label="done" size={16} weight="bold" className="text-leaf max-sm:hidden" />}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function UseAsAssistant({ datasetId, name, main = false }: { datasetId: string; name: string; main?: boolean }) {
  const router = useRouter();
  const { toast } = useFeedback();
  async function make() {
    try {
      const { assistant } = await api<{ assistant: { id: string } }>("/api/ws/assistants/from-dataset", "POST", { dataset_id: datasetId, name });
      router.push(`/app/assistants/${assistant.id}`);
    } catch (e) {
      toast(errorText(e));
    }
  }
  return (
    <section className="panel flex flex-wrap items-center justify-between gap-4 p-6 sm:px-8">
      <div><h2 className="title text-2xl">Use the same data in an assistant</h2><p className="mt-1 max-w-[52ch] text-soft">No training needed. It is ready in seconds and answers from your exact rows.</p></div>
      <Button look={main ? "main" : "line"} onClick={make}>Make an assistant</Button>
    </section>
  );
}

const INSTALL_POLL_MS = 3000;

/** Installs the training tools on this computer and shows the installer's own last line. */
export function InstallTools({ initial, onReady }: { initial: LocalTrainer; onReady: () => void }) {
  const { toast } = useFeedback();
  const [trainer, setTrainer] = useState(initial);
  const ready = useRef(onReady);
  useEffect(() => { ready.current = onReady; }, [onReady]);

  useEffect(() => {
    if (trainer.ready) return ready.current();
    if (!trainer.installing) return;
    const timer = setTimeout(async () => {
      const pc = await loadComputer();
      setTrainer((t) => (pc.local ? pc.trainer : { ...t })); // a new object keeps the check going
    }, INSTALL_POLL_MS);
    return () => clearTimeout(timer);
  }, [trainer]);

  if (trainer.installing) {
    return <div role="status" className="flex gap-3 rounded-md border border-line bg-mist p-4"><Spinner className="mt-1 text-leaf" /><div className="min-w-0"><p className="font-semibold">Installing</p><p className="text-soft">This can take several minutes. You can leave this page.</p><p className="mt-1 truncate font-mono text-sm text-soft">{trainer.last_line}</p></div></div>;
  }
  return (
    <div className="space-y-4">
      {trainer.error && <Notice kind="bad" title="Not installed">{trainer.error}</Notice>}
      <Button onClick={async () => {
        try {
          setTrainer((await api<{ trainer: LocalTrainer }>("/api/local/trainer/install", "POST")).trainer);
        } catch (e) {
          toast(errorText(e));
        }
      }}>{trainer.error ? "Try again" : "Install training tools"}</Button>
    </div>
  );
}

export function ModelLine({ model }: { model: string }) {
  return <p className="-mt-3 mb-7 flex flex-wrap items-baseline gap-x-3 text-soft">{model ? <>Model: <strong className="text-ink [overflow-wrap:anywhere]">{model}</strong></> : "No model chosen yet."}<Link className="link" href="/app/training/new">{model ? "Change" : "Choose one"}</Link></p>;
}
