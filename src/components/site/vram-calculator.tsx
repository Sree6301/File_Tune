"use client";

import { useState } from "react";
import { Select } from "@/components/ui/field";
import { estimateVram, fitOn, type Fit, type Method } from "@/lib/vram";

const SIZES = [[0.5, "0.5B, such as Qwen2.5 0.5B"], [1.5, "1.5B, such as Qwen2.5 1.5B"], [3, "3B, such as Llama 3.2 3B"], [7, "7B, such as Mistral 7B"], [8, "8B, such as Llama 3.1 8B"], [14, "14B, such as Qwen2.5 14B"]] as const;
const METHODS: [Method, string][] = [["qlora", "QLoRA (4-bit)"], ["lora", "LoRA (16-bit)"], ["dora", "DoRA (16-bit)"], ["full", "Full training"]];
const CARDS = [["Free Kaggle or Colab T4", 15], ["RTX 3090 or 4090", 24], ["NVIDIA A100", 40]] as const;
const FIT: Record<Fit, { label: string; bar: string }> = {
  fits: { label: "Fits", bar: "bg-leaf" },
  tight: { label: "Tight; use a shorter context", bar: "bg-edge" },
  no: { label: "Does not fit", bar: "bg-stop" },
};

export function VramCalculator() {
  const [billions, setBillions] = useState(1.5);
  const [method, setMethod] = useState<Method>("qlora");
  const [context, setContext] = useState(1024);
  const [batch, setBatch] = useState(1);
  const [rank, setRank] = useState(16);
  const estimate = estimateVram({ billions, method, context, batch, rank });
  const parts = [["Model", estimate.weights], ["Training state", estimate.training], ["Text being processed", estimate.activations], ["GPU software", estimate.overhead]] as const;

  return (
    <div className="grid gap-12 lg:grid-cols-[5fr_6fr] lg:gap-20">
      <div className="space-y-5">
        <Select label="Model size" value={billions} onChange={(e) => setBillions(Number(e.target.value))}>{SIZES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Select>
        <Select label="Method" value={method} onChange={(e) => setMethod(e.target.value as Method)}>{METHODS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</Select>
        <Select label="Longest text, in tokens" hint="1,024 tokens is about 750 English words." value={context} onChange={(e) => setContext(Number(e.target.value))}>{[512, 1024, 2048, 4096].map((v) => <option key={v} value={v}>{v.toLocaleString("en-IN")}</option>)}</Select>
        <div className="grid grid-cols-2 gap-5">
          <Select label="Batch size" value={batch} onChange={(e) => setBatch(Number(e.target.value))}>{[1, 2, 4].map((v) => <option key={v}>{v}</option>)}</Select>
          <Select label="LoRA rank" disabled={method === "full"} value={rank} onChange={(e) => setRank(Number(e.target.value))}>{[8, 16, 32].map((v) => <option key={v}>{v}</option>)}</Select>
        </div>
      </div>
      <div aria-live="polite">
        <p className="text-lg text-soft">Memory needed, estimated</p>
        <p className="display mt-1 text-7xl tabular-nums">{estimate.total.toFixed(1)} GB</p>
        <dl className="mt-7 divide-y divide-line border-y border-line tabular-nums">
          {parts.map(([label, gb]) => <div key={label} className="flex justify-between py-2.5"><dt className="text-soft">{label}</dt><dd>{gb.toFixed(1)} GB</dd></div>)}
        </dl>
        <ul className="mt-8 space-y-5">
          {CARDS.map(([name, gb]) => {
            const fit = FIT[fitOn(estimate.total, gb)];
            return (
              <li key={name}>
                <div className="flex justify-between gap-4"><span className="font-semibold">{name}</span><span className="text-soft">{fit.label}</span></div>
                <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full transition-[width] duration-500 ease-settle ${fit.bar}`} style={{ width: `${Math.min(100, (estimate.total / gb) * 100)}%` }} /></div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
