"use client";

import { ArrowClockwiseIcon, type Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";

export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="title text-[clamp(2rem,4vw,2.7rem)] [overflow-wrap:anywhere]">{title}</h1>
        {sub && <p className="mt-2 max-w-[62ch] text-soft">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

export function Empty({ icon: Glyph, title, children, action }: { icon: Icon; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel enter px-6 py-14 sm:px-12">
      <Glyph aria-hidden size={40} className="text-leaf" />
      <h2 className="title mt-5 text-2xl">{title}</h2>
      <p className="mt-2 max-w-[52ch] text-soft">{children}</p>
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

/** Shows a placeholder, an error with a retry, or the content. Old content stays while refreshing. */
export function Loaded<T>({ resource, children, lines = 4 }: { resource: { data: T | null; error: string; reload: () => Promise<void> }; children: (data: T) => ReactNode; lines?: number }) {
  if (resource.data !== null) return <div className="enter">{children(resource.data)}</div>;
  if (resource.error) {
    return (
      <Notice kind="bad" title="This did not load">
        <p>{resource.error}</p>
        <Button look="line" className="mt-3" onClick={resource.reload}><ArrowClockwiseIcon aria-hidden size={18} />Try again</Button>
      </Notice>
    );
  }
  return (
    <div role="status" className="panel space-y-5 p-6">
      <span className="sr-only">Loading</span>
      {Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton h-5" style={{ width: `${88 - i * 13}%` }} />)}
    </div>
  );
}

export function Facts({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) {
  return (
    <dl className="panel grid divide-line max-sm:divide-y sm:auto-cols-fr sm:grid-flow-col sm:divide-x">
      {items.map(({ label, value, note }) => (
        <div key={label} className="px-6 py-5">
          <dt className="text-soft">{label}</dt>
          <dd>
            <span className="title block text-4xl tabular-nums">{value}</span>
            {note && <span className="mt-1 block text-[0.94rem] text-soft">{note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
