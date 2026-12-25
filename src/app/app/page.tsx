"use client";

import { ArrowRightIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AddContent } from "@/components/app/add-content";
import { AssistantRows } from "@/components/app/assistant-rows";
import { ModelPicker } from "@/components/app/model-picker";
import { Facts, Loaded, PageTitle } from "@/components/app/parts";
import { useAccount } from "@/components/app/shell";
import { useNewAssistant } from "@/components/app/use-new-assistant";
import { Notice, Tag } from "@/components/ui/notice";
import { api } from "@/lib/api";
import { plural, shortModel, when } from "@/lib/format";
import { PLACE, RUN_STATUS } from "@/lib/training";
import type { AssistantView, QuestionList, RunRow, Usage } from "@/lib/types";
import { useResource } from "@/lib/use-resource";
import { loadAssistants } from "@/lib/workspace";

type Overview = { assistants: AssistantView[]; usage: Usage; questions: QuestionList; runs: RunRow[] };

const load = async (): Promise<Overview> => {
  const [assistants, { usage }, questions, { runs }] = await Promise.all([
    loadAssistants(), api<{ usage: Usage }>("/api/ws/usage"), api<QuestionList>("/api/ws/questions"), api<{ runs: RunRow[] }>("/api/train/runs"),
  ]);
  return { assistants, usage, questions, runs };
};

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

export default function HomeScreen() {
  const { user } = useAccount();
  const overview = useResource(load, []);
  return (
    <>
      <PageTitle title={`${greeting()}${user?.org ? `, ${user.org}` : ""}`} />
      <Loaded resource={overview}>{(data) => (data.assistants.length || data.runs.length ? <Working {...data} /> : <FirstSteps />)}</Loaded>
    </>
  );
}

/** Nothing made yet: the most used base models to train, or a file to answer from. */
function FirstSteps() {
  const router = useRouter();
  const { getKb, assistantId } = useNewAssistant("");
  return (
    <div className="grid items-start gap-x-10 gap-y-14 xl:grid-cols-[3fr_2fr]">
      <section>
        <h2 className="title text-3xl">Train your own model</h2>
        <p className="mt-2 mb-6 max-w-[58ch] text-soft">Choose a base model, add your examples, and it trains on your free Kaggle GPU. These are the most used ones on Hugging Face.</p>
        <ModelPicker short onChoose={(m) => router.push(`/app/training/new/data?model=${encodeURIComponent(m.id)}`)} />
        <p className="mt-4"><Link className="link" href="/app/training/new">See more models</Link></p>
      </section>
      <section>
        <h2 className="title text-3xl">Or answer from a file</h2>
        <p className="mt-2 mb-6 text-soft">Best for prices, policies and FAQs. It is ready in seconds, and every answer shows the line it came from.</p>
        <AddContent getKb={getKb} onAdded={() => router.push(`/app/assistants/${assistantId()}`)} />
      </section>
    </div>
  );
}

function Trainings({ runs }: { runs: RunRow[] }) {
  return (
    <section>
      <div className="mt-10 mb-4 flex items-baseline justify-between"><h2 className="title text-2xl">Your models</h2><Link className="link" href="/app/training">See all</Link></div>
      <ul className="panel divide-y divide-line overflow-hidden">
        {runs.slice(0, 3).map((r) => (
          <li key={r.id}><Link href={`/app/training/${r.id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-leaf-tint/50 focus-visible:-outline-offset-2 sm:px-6"><span className="min-w-0"><span className="block text-lg font-semibold [overflow-wrap:anywhere]">{r.name}</span><span className="block text-soft">{shortModel(r.base_model)}, {PLACE[r.target]}. {when(r.created_at)}</span></span><Tag kind={RUN_STATUS[r.status]?.kind}>{RUN_STATUS[r.status]?.label ?? r.status}</Tag></Link></li>
        ))}
      </ul>
    </section>
  );
}

function Working({ assistants, usage, questions, runs }: Overview) {
  const waiting = questions.questions.filter((q) => q.status === "no_answer").length;
  const live = assistants.filter((a) => a.live).length;
  const { month } = questions;
  return (
    <div className="space-y-6">
      {usage.warning === "100_pct" && <Notice kind="bad" title="Monthly limit reached">You used all {usage.limit.toLocaleString("en-IN")} questions. Visitors get no answers until the 1st.</Notice>}
      {waiting > 0 && (
        <Link href="/app/questions" className="on-dark group flex items-center justify-between gap-6 rounded-lg bg-leaf-deep p-6 text-white transition-colors hover:bg-leaf sm:p-8">
          <span><span className="title block text-3xl">{plural(waiting, "question")} had no answer</span><span className="mt-2 block text-white/85">Write each answer once and your assistant gives it from then on.</span></span>
          <ArrowRightIcon aria-hidden size={30} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" />
        </Link>
      )}
      <Facts items={[
        { label: "Questions this month", value: usage.used.toLocaleString("en-IN"), note: `of ${usage.limit.toLocaleString("en-IN")} included` },
        { label: "Answered from your files", value: month.answered.toLocaleString("en-IN"), note: `${month.no_answer.toLocaleString("en-IN")} had no answer${month.failed ? `, ${month.failed} failed` : ""}` },
        { label: "Live assistants", value: live, note: assistants.length > live ? `${plural(assistants.length - live, "draft")} not published` : "All published" },
      ]} />
      {assistants.length > 0 && (
        <section>
          <div className="mt-10 mb-4 flex items-baseline justify-between"><h2 className="title text-2xl">Your assistants</h2><Link className="link" href="/app/assistants">See all</Link></div>
          <AssistantRows assistants={assistants.slice(0, 4)} />
        </section>
      )}
      {runs.length > 0 && <Trainings runs={runs} />}
    </div>
  );
}
