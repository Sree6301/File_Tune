import { CheckCircleIcon, InfoIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";

type Kind = "good" | "info" | "warn" | "bad";

const STYLE: Record<Kind, { box: string; icon: typeof InfoIcon }> = {
  good: { box: "border-leaf/35 bg-leaf-tint", icon: CheckCircleIcon },
  info: { box: "border-line bg-mist", icon: InfoIcon },
  warn: { box: "border-edge bg-paper", icon: WarningIcon },
  bad: { box: "border-stop/40 bg-stop-tint", icon: WarningCircleIcon },
};

export function Notice({ kind = "info", title, children, className = "" }: { kind?: Kind; title: string; children?: ReactNode; className?: string }) {
  const { box, icon: Icon } = STYLE[kind];
  return (
    <div role={kind === "bad" ? "alert" : undefined} className={`flex gap-3 rounded-md border p-4 ${box} ${className}`}>
      <Icon aria-hidden size={22} weight="bold" className={`mt-px shrink-0 ${kind === "bad" ? "text-stop" : kind === "good" ? "text-leaf" : "text-ink"}`} />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-1 text-soft [overflow-wrap:anywhere]">{children}</div>}
      </div>
    </div>
  );
}

const TAG: Record<Kind | "plain", string> = {
  good: "bg-leaf-tint text-leaf-deep",
  info: "bg-mist text-ink border border-line",
  warn: "border border-edge text-ink",
  bad: "bg-stop-tint text-stop",
  plain: "border border-line text-soft",
};

export function Tag({ kind = "plain", children }: { kind?: Kind | "plain"; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center rounded-sm px-2 pt-0.5 text-sm font-semibold whitespace-nowrap ${TAG[kind]}`}>{children}</span>;
}
