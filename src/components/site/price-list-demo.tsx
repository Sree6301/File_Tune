"use client";

import { FileCsvIcon, PaperPlaneRightIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { Spinner } from "@/components/ui/button";
import { api, errorText } from "@/lib/api";
import { cleanAnswer } from "@/lib/format";

/** The same four rows the server reads for POST /api/public/sample-answer. */
const ROWS = [
  ["Consultation", "Rs 300", "15 minutes"],
  ["Teeth cleaning", "Rs 800", "30 minutes"],
  ["Tooth filling", "Rs 1200", "45 minutes"],
  ["Root canal", "Rs 4500", "90 minutes"],
] as const;

const TRY = ["How much is teeth cleaning?", "How long is a root canal?", "Do you have parking?"];
const NO_ANSWER = "The price list does not say this.";

type Reply = { question: string; text: string; row: string | null; state: "answered" | "refused" | "failed" | "waiting" };

// What the server really replies to the first question, so the page is complete before anyone types.
const FIRST: Reply = { question: TRY[0]!, text: "The price of Teeth cleaning is Rs 800.", row: "Teeth cleaning", state: "answered" };

export function PriceListDemo() {
  const [reply, setReply] = useState<Reply>(FIRST);
  const [draft, setDraft] = useState("");
  const waiting = reply.state === "waiting";

  async function ask(question: string) {
    setReply({ question, text: "", row: null, state: "waiting" });
    try {
      const r = await api<{ refused: boolean; reply: string }>("/api/public/sample-answer", "POST", { message: question });
      const text = cleanAnswer(r.reply);
      const row = r.refused ? null : (ROWS.find(([name]) => text.toLowerCase().includes(name.toLowerCase()))?.[0] ?? null);
      setReply({ question, text: r.refused ? NO_ANSWER : text, row, state: r.refused ? "refused" : "answered" });
    } catch (e) {
      setReply({ question, text: errorText(e), row: null, state: "failed" });
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const question = draft.trim();
    if (!question || waiting) return;
    setDraft("");
    void ask(question);
  }

  return (
    <div className="overflow-hidden rounded-lg bg-paper text-ink shadow-lift ring-1 ring-ink/10">
      <div className="flex items-center gap-2 border-b border-line px-5 pt-3.5 pb-3 font-semibold">
        <FileCsvIcon aria-hidden size={22} className="text-leaf" />
        Sample price list.csv
      </div>
      <table className="w-full text-left tabular-nums">
        <thead className="text-[0.94rem] text-soft">
          <tr>{["Treatment", "Price", "Duration"].map((h) => <th key={h} scope="col" className="border-b border-line px-5 pt-2.5 pb-2 font-medium not-first:border-l">{h}</th>)}</tr>
        </thead>
        <tbody>
          {ROWS.map((row) => {
            const hit = reply.row === row[0];
            return (
              <tr key={hit ? `${row[0]}-${reply.question}` : row[0]} className={hit ? "swept" : undefined}>
                {row.map((cell) => <td key={cell} className="border-b border-line px-5 pt-2.5 pb-2 not-first:border-l">{cell}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="bg-mist p-5">
        <div aria-live="polite" className="flex min-h-[150px] flex-col items-start gap-3">
          <p className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-leaf px-4 pt-2.5 pb-2 text-white">{reply.question}</p>
          <div key={reply.question + reply.state} className="enter max-w-[92%] rounded-lg rounded-bl-sm border border-line bg-paper px-4 pt-2.5 pb-2">
            {waiting ? <span className="flex items-center gap-2 text-soft"><Spinner /> Reading the price list</span> : reply.text}
            {reply.row && (
              <p className="mt-2 border-t border-line pt-2 text-[0.94rem] text-soft">
                From <mark className="rounded-xs bg-mark px-1 text-ink">{reply.row}</mark> in Sample price list.csv
              </p>
            )}
            {reply.state === "refused" && <p className="mt-2 border-t border-line pt-2 text-[0.94rem] text-soft">No line matches, so Kaveri does not guess.</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {TRY.map((q) => (
            <button key={q} type="button" disabled={waiting} onClick={() => ask(q)} aria-pressed={reply.question === q}
              className="min-h-9 rounded-md border border-edge bg-paper px-3 pt-1.5 pb-1 text-[0.94rem] font-medium transition-colors hover:border-ink aria-pressed:border-leaf aria-pressed:bg-leaf-tint">
              {q}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} autoComplete="off" aria-label="Ask about this price list" placeholder="Ask about this price list" className="field" />
          <button className="btn btn-main w-12 shrink-0 px-0" disabled={waiting} aria-label="Ask"><PaperPlaneRightIcon size={20} weight="fill" /></button>
        </form>
      </div>
    </div>
  );
}
