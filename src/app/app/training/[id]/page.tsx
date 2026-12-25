"use client";

import { useParams } from "next/navigation";
import { LocalRunView } from "@/components/app/local-run";
import { Loaded } from "@/components/app/parts";
import { RunView } from "@/components/app/run-view";
import { api, ApiError } from "@/lib/api";
import type { Run } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

/** Runs that Kaveri does on this computer are kept separately, so the server answers 404 for them here. */
async function load(id: string): Promise<{ run: Run | null }> {
  try {
    return await api<{ run: Run }>(`/api/train/runs/${id}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return { run: null };
    throw e;
  }
}

export default function RunScreen() {
  const { id } = useParams<{ id: string }>();
  const resource = useResource(() => load(id), [id]);
  return <Loaded resource={resource}>{({ run }) => (run ? <RunView key={id} initial={run} /> : <LocalRunView id={id} />)}</Loaded>;
}
