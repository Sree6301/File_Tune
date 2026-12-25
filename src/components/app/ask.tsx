"use client";

import { PaperPlaneRightIcon } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { Button, Spinner } from "@/components/ui/button";
import { TextArea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { useFeedback } from "@/components/ui/feedback";
import { api, errorText } from "@/lib/api";
import { cleanAnswer } from "@/lib/format";
import { REFUSAL } from "@/lib/site";
import type { AssistantView, Citation, TestResult } from "@/lib/types";
import { saveCorrection } from "@/lib/workspace";

export function AskBox({ label, busy, onAsk, maxLength = 300 }: { label: string; busy: boolean; onAsk: (text: string) => void; maxLength?: number }) {
  const [draft, setDraft] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    onAsk(text);
  };
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={maxLength} autoComplete="off" aria-label={label} placeholder={label} className="field" />
      <button className="btn btn-main w-12 shrink-0 px-0" disabled={busy || !draft.trim()} aria-label="Send"><PaperPlaneRightIcon size={20} weight="fill" /></button>
    </form>
  );
}

export function Source({ doc, quote }: Citation) {
  const own = doc.startsWith("Approved Answer");
  return (
    <figure>
      <figcaption className="mb-1.5 font-semibold [overflow-wrap:anywhere]">{own ? "Answer written by your team" : doc}</figcaption>
      {!own && <blockquote className="leading-8"><mark className="swept bg-transparent box-decoration-clone px-1 text-ink">{quote}</mark></blockquote>}
    </figure>
  );
}

type FixItem = { kb_id: string; assistant_id: string; question: string; wrong: string };

export function FixAnswer({ item, onSaved, onCancel, cancelLabel = "Cancel" }: { item: FixItem; onSaved: () => void; onCancel?: () => void; cancelLabel?: string }) {
  const { toast } = useFeedback();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function save() {
    if (!text.trim()) return setError("Write an answer first.");
    setError("");
    try {
      await saveCorrection(item, text.trim());
      toast("Saved and tested. The assistant now gives your answer.");
      onSaved();
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <div className="enter space-y-4">
      <TextArea label="Write the correct answer" hint="The assistant uses these words the next time someone asks." value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} error={error} />
      <div className="flex flex-wrap gap-3">
        <Button onClick={save}>Save and test</Button>
        {onCancel && <Button look="line" onClick={onCancel}>{cancelLabel}</Button>}
      </div>
    </div>
  );
}

type Exchange = { question: string; result: TestResult | null };

/** Ask on the left, evidence on the right. */
export function TestBench({ assistant, suggestions }: { assistant: AssistantView; suggestions: string[] }) {
  const [current, setCurrent] = useState<Exchange | null>(null);
  const [fixing, setFixing] = useState(false);
  const busy = current !== null && current.result === null;

  async function ask(question: string) {
    setFixing(false);
    setCurrent({ question, result: null });
    let result: TestResult;
    try {
      result = await api<TestResult>(`/api/ws/assistants/${assistant.id}/test`, "POST", { message: question });
    } catch (e) {
      result = { ok: false, error: errorText(e) };
    }
    setCurrent({ question, result });
  }

  const result = current?.result;
  const answer = result?.ok ? cleanAnswer(result.reply) : result?.refused ? REFUSAL : "";

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section aria-label="Conversation" className="panel flex min-h-[420px] flex-col p-6">
        <div aria-live="polite" className="flex flex-1 flex-col items-start gap-3">
          {current ? (
            <>
              <p className="ml-auto max-w-[85%] rounded-lg rounded-br-sm bg-leaf px-4 pt-2.5 pb-2 text-white [overflow-wrap:anywhere]">{current.question}</p>
              {busy && <p className="flex items-center gap-2 px-1 text-soft"><Spinner /> Reading your files</p>}
              {answer && <p className="enter max-w-[90%] rounded-lg rounded-bl-sm bg-mist px-4 pt-2.5 pb-2 whitespace-pre-line [overflow-wrap:anywhere]">{answer}</p>}
              {result && !answer && <Notice kind="bad" title="No answer came back">{result.error}</Notice>}
            </>
          ) : (
            <p className="max-w-[34ch] text-xl text-soft">Ask what your customers ask. Only you can see this.</p>
          )}
        </div>
        {suggestions.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {suggestions.map((q) => <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className="min-h-9 rounded-md border border-edge px-3 pt-1.5 pb-1 text-left text-[0.94rem] font-medium transition-colors hover:border-ink hover:bg-mist">{q}</button>)}
          </div>
        )}
        <div className="mt-4"><AskBox label="Ask a question" busy={busy} onAsk={ask} /></div>
      </section>

      <section aria-label="Source" className="panel p-6">
        <h2 className="title text-2xl">Where the answer came from</h2>
        {!answer || !result ? (
          <p className="mt-3 text-soft">The exact lines from your file appear here.</p>
        ) : (
          <div key={current.question} className="mt-5 space-y-6">
            {result.ok ? result.citations?.map((c) => <Source key={c.doc + c.quote} {...c} />) : <p>Your files do not say this. Visitors get the same reply. Add a file, or write the answer yourself.</p>}
            {fixing ? (
              <FixAnswer item={{ kb_id: assistant.kb_id, assistant_id: assistant.id, question: current.question, wrong: result.ok ? answer : "" }} onSaved={() => ask(current.question)} onCancel={() => setFixing(false)} />
            ) : (
              <Button look="line" onClick={() => setFixing(true)}>{result.ok ? "This answer is wrong" : "Write the answer"}</Button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
