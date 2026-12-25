"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Notice, Tag } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { plural } from "@/lib/format";
import { MIN_ROWS } from "@/lib/training";
import type { DatasetPreview, Layout } from "@/lib/types";

const FOUND = {
  pairs: (l: Partial<Layout>) => <>Questions from <strong className="text-ink">{l.question}</strong>, answers from <strong className="text-ink">{l.answer}</strong>.</>,
  chat: () => <>Conversations. Each reply is one example.</>,
  text: () => <>Plain text without questions. The model learns its style and wording.</>,
};

/** What was found in the file, with a way to correct it. */
export function DataCheck({ data, problem, onChanged }: { data: DatasetPreview; problem: string; onChanged: () => Promise<void> }) {
  const { dataset: d, preview_rows: rows = [] } = data;
  const [editing, setEditing] = useState(false);
  const columns = d.report?.columns ?? [];
  const layout = d.report?.layout ?? {};
  const enough = !problem && d.row_count >= MIN_ROWS;
  const open = editing || Boolean(problem);
  return (
    <section className="panel p-6 sm:p-8">
      <div className="flex items-center justify-between gap-4"><h2 className="title text-2xl [overflow-wrap:anywhere]">{d.name}</h2><Tag kind={enough ? "good" : "warn"}>{problem ? "Look at the columns" : enough ? "Ready" : "Too small"}</Tag></div>
      {problem ? <Notice kind="bad" className="mt-4" title="No examples were found">{problem}</Notice> : (
        <>
          <p className="mt-2 text-soft">{plural(d.row_count, "example")} ready.{d.duplicates_removed > 0 && ` ${plural(d.duplicates_removed, "repeated one")} removed.`}{Boolean(d.report?.incomplete_rows) && ` ${plural(d.report!.incomplete_rows!, "row")} without an answer left out.`}{d.pii_redacted > 0 && ` ${plural(d.pii_redacted, "personal detail")} masked.`}</p>
          {layout.kind && <p className="text-soft">{FOUND[layout.kind](layout)}{columns.length > 1 && !open && <> <button type="button" className="link" onClick={() => setEditing(true)}>Change</button></>}</p>}
        </>
      )}
      {open && columns.length > 0 && <Columns id={d.id} columns={columns} layout={layout} onDone={async () => { await onChanged(); setEditing(false); }} onCancel={problem ? undefined : () => setEditing(false)} />}
      {!problem && !open && rows.slice(0, 2).map((r, i) => (
        <div key={i} className="mt-4 border-t border-line pt-4">{r.instruction && <p className="font-semibold [overflow-wrap:anywhere]">{r.instruction.slice(0, 200)}</p>}<p className="mt-1 text-soft [overflow-wrap:anywhere]">{r.output.slice(0, 300)}</p></div>
      ))}
      {!enough && !problem && <Notice kind="warn" className="mt-5" title={`Training needs at least ${MIN_ROWS} examples`}>An assistant works well with this much data.</Notice>}
    </section>
  );
}

function Columns({ id, columns, layout, onDone, onCancel }: { id: string; columns: string[]; layout: Partial<Layout>; onDone: () => Promise<void>; onCancel?: () => void }) {
  const [question, setQuestion] = useState(layout.kind === "text" ? "" : layout.question || columns[0]!);
  const [answer, setAnswer] = useState(layout.answer || columns[1] || columns[0]!);
  const [error, setError] = useState("");
  async function save() {
    setError("");
    try {
      await api(`/api/v3/datasets/${id}/validate-clean`, "POST", { kind: question ? "pairs" : "text", question, answer });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    }
  }
  return (
    <div className="mt-5 space-y-5 border-t border-line pt-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Question column" value={question} onChange={(e) => setQuestion(e.target.value)}>{columns.map((c) => <option key={c}>{c}</option>)}<option value="">None, learn from text only</option></Select>
        <Select label={question ? "Answer column" : "Text column"} value={answer} onChange={(e) => setAnswer(e.target.value)}>{columns.map((c) => <option key={c}>{c}</option>)}</Select>
      </div>
      {error && <Notice kind="bad" title="These columns do not work">{error}</Notice>}
      <div className="flex gap-3"><Button onClick={save}>Use these columns</Button>{onCancel && <Button look="quiet" onClick={onCancel}>Cancel</Button>}</div>
    </div>
  );
}
