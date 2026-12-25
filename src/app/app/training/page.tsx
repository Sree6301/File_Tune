"use client";

import { CaretRightIcon, GraduationCapIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { Tag } from "@/components/ui/notice";
import { api } from "@/lib/api";
import { shortModel, when } from "@/lib/format";
import { PLACE, RUN_STATUS } from "@/lib/training";
import type { RunRow } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

export default function TrainingScreen() {
  const runs = useResource(async () => (await api<{ runs: RunRow[] }>("/api/train/runs")).runs, []);
  const start = <Link href="/app/training/new" className="btn btn-main">New training</Link>;
  return (
    <>
      <PageTitle title="Training" sub="Teach a small model your way of answering. For facts and prices, an assistant is usually better.">{Boolean(runs.data?.length) && start}</PageTitle>
      <Loaded resource={runs}>
        {(list) => list.length ? (
          <ul className="panel divide-y divide-line overflow-hidden">
            {list.map((run) => {
              const { kind, label } = RUN_STATUS[run.status] ?? { kind: "plain" as const, label: run.status };
              return (
                <li key={run.id}>
                  <Link href={`/app/training/${run.id}`} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-leaf-tint/50 focus-visible:-outline-offset-2 sm:px-6">
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-semibold [overflow-wrap:anywhere]">{run.name}</span>
                      <span className="block text-soft">{shortModel(run.base_model)}, {PLACE[run.target]}. {when(run.created_at)}</span>
                    </span>
                    <Tag kind={kind}>{label}</Tag>
                    <CaretRightIcon aria-hidden size={18} className="text-soft transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty icon={GraduationCapIcon} title="No training yet" action={<><Link href="/app/training/new" className="btn btn-main">Choose a model</Link><Link href="/learn/prepare-your-data" className="btn btn-line">How to prepare data</Link></>}>Choose a model, add a file with at least 10 examples, and train it on a free GPU.</Empty>
        )}
      </Loaded>
    </>
  );
}
