"use client";

import { QuestionIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { FixAnswer } from "@/components/app/ask";
import { Empty, Loaded, PageTitle } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/notice";
import { api } from "@/lib/api";
import { cleanAnswer, when } from "@/lib/format";
import type { Question, QuestionList } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

const SHOWN = 200;
type Filter = "no_answer" | "corrected" | "all";
const FILTERS: [Filter, string][] = [["no_answer", "No answer"], ["corrected", "Answered by you"], ["all", "All"]];
const STATUS = { answered: ["good", "Answered"], no_answer: ["warn", "No answer"], corrected: ["info", "Answered by you"], failed: ["bad", "Failed"] } as const;

export default function QuestionsScreen() {
  const list = useResource(() => api<QuestionList>("/api/ws/questions"), []);
  return (
    <>
      <PageTitle title="Questions" sub="What visitors asked, and what your files could not answer." />
      <Loaded resource={list}>
        {({ questions }) => questions.length ? <Inbox questions={questions} reload={list.reload} /> : <Empty icon={QuestionIcon} title="No visitor questions yet" action={<Link href="/app/assistants" className="btn btn-main">See assistants</Link>}>Questions arrive here after you publish an assistant and people use it on your website.</Empty>}
      </Loaded>
    </>
  );
}

function Inbox({ questions, reload }: { questions: Question[]; reload: () => Promise<void> }) {
  const [filter, setFilter] = useState<Filter>(() => (questions.some((q) => q.status === "no_answer") ? "no_answer" : "all"));
  const [openId, setOpenId] = useState("");
  const detail = useRef<HTMLDivElement>(null);
  const matches = (f: Filter) => questions.filter((q) => f === "all" || q.status === f);
  const shown = matches(filter).slice(0, SHOWN);
  const open = shown.find((q) => q.id === openId) ?? shown[0];
  const next = open && shown[shown.indexOf(open) + 1];

  const show = (id: string) => {
    setOpenId(id);
    if (window.innerWidth < 1024) requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="min-h-10 rounded-md border border-edge bg-paper px-4 pt-1.5 pb-1 font-medium transition-colors hover:border-ink aria-pressed:border-leaf aria-pressed:bg-leaf aria-pressed:text-white">
            {label} <span className="tabular-nums opacity-80">{matches(key).length}</span>
          </button>
        ))}
      </div>
      {!open ? (
        <p className="panel p-6 text-soft">{filter === "no_answer" ? "Nothing is waiting for you." : "Nothing here yet."}</p>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[5fr_7fr]">
          <ul className="panel max-h-[70dvh] divide-y divide-line overflow-y-auto">
            {shown.map((q) => (
              <li key={q.id}>
                <button type="button" onClick={() => show(q.id)} aria-pressed={q === open} className="w-full px-5 py-3.5 text-left transition-colors hover:bg-mist focus-visible:-outline-offset-2 aria-pressed:bg-leaf-tint">
                  <span className="block font-semibold [overflow-wrap:anywhere]">{q.question}</span>
                  <span className="mt-1 flex items-center justify-between gap-3 text-[0.94rem] text-soft">{when(q.created_at)}{filter === "all" && <Tag kind={STATUS[q.status][0]}>{STATUS[q.status][1]}</Tag>}</span>
                </button>
              </li>
            ))}
          </ul>
          <div ref={detail} className="scroll-mt-20"><Detail key={open.id} question={open} onSaved={reload} onSkip={next && (() => show(next.id))} /></div>
        </div>
      )}
    </>
  );
}

function Detail({ question: q, onSaved, onSkip }: { question: Question; onSaved: () => Promise<void>; onSkip?: () => void }) {
  const [fixing, setFixing] = useState(q.status === "no_answer");
  const answer = cleanAnswer(q.answer);
  const item = { kb_id: q.kb_id, assistant_id: q.assistant_id, question: q.question, wrong: q.status === "answered" ? answer : "" };
  return (
    <section className="panel enter space-y-6 p-6 sm:p-8">
      <div>
        <h2 className="title text-3xl [overflow-wrap:anywhere]">{q.question}</h2>
        <p className="mt-2 text-soft">{q.assistant_name || "Deleted assistant"}, {when(q.created_at)}</p>
      </div>
      {q.status === "failed" ? <p>Something went wrong on our side, so the visitor got no reply.</p> : q.status === "no_answer" ? <p>The visitor was told that your files do not say this.</p> : (
        <div><h3 className="text-base text-soft">The visitor was told</h3><p className="mt-1 whitespace-pre-line">{answer}</p></div>
      )}
      {q.corrected_answer && <div><h3 className="text-base text-soft">Your answer, used from now on</h3><p className="mt-1 whitespace-pre-line">{q.corrected_answer}</p></div>}
      {q.assistant_id && !q.corrected_answer && q.status !== "failed" && (
        fixing ? <FixAnswer item={item} onSaved={onSaved} onCancel={q.status === "no_answer" ? onSkip : () => setFixing(false)} cancelLabel={q.status === "no_answer" ? "Skip" : "Cancel"} /> : <Button look="line" onClick={() => setFixing(true)}>This answer is wrong</Button>
      )}
    </section>
  );
}
