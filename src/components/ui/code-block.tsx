"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";

export function CodeBlock({ code, label = "Copy code" }: { code: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = () => navigator.clipboard.writeText(code).then(() => setState("copied"), () => setState("failed"));

  return (
    <div className="on-dark overflow-hidden rounded-md bg-ink text-white">
      <pre tabIndex={0} className="overflow-x-auto p-5 pb-3 font-mono text-[0.86rem] leading-7">{code}</pre>
      <div className="flex justify-end px-3 pb-3">
        <button type="button" onClick={copy} className="inline-flex min-h-9 items-center gap-2 rounded-md px-3 pt-1 pb-0.5 font-sans text-[0.94rem] font-semibold hover:bg-white/12">
          {state === "copied" ? <CheckIcon aria-hidden size={18} weight="bold" /> : <CopyIcon aria-hidden size={18} />}
          <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select the text to copy it" : label}</span>
        </button>
      </div>
    </div>
  );
}
