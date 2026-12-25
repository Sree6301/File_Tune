"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loaded, PageTitle } from "@/components/app/parts";
import { Button, Spinner } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { TextArea } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { plural } from "@/lib/format";
import type { Agent, AgentRun } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

const loadAgent = async (id: string): Promise<Agent> => {
  const found = (await api<{ agents: Agent[] }>("/api/ws/agents")).agents.find((a) => a.id === id);
  if (!found) throw new Error("This agent was not found. It may have been deleted.");
  return found;
};

export default function AgentScreen() {
  const { id } = useParams<{ id: string }>();
  const agent = useResource(() => loadAgent(id), [id]);
  return <Loaded resource={agent}>{(a) => <Workbench agent={a} />}</Loaded>;
}

const describeStep = ({ tool, input, output }: AgentRun["steps"][number]): [string, string] => {
  if (tool === "knowledge_base") return ["Searched your files", `${plural(parseInt(output, 10) || 0, "matching part")} found`];
  if (tool === "calculator") return ["Used the calculator", `${input} = ${output}`];
  if (tool === "model") return ["Wrote the answer", input.replace(/^\w+:/, "")];
  return [tool, output];
};

function Workbench({ agent }: { agent: Agent }) {
  const router = useRouter();
  const { confirm, toast } = useFeedback();
  const [run, setRun] = useState<AgentRun | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const task = String(new FormData(e.currentTarget).get("task") ?? "").trim();
    if (!task) return setError("Describe the task first.");
    setBusy(true);
    setError("");
    setRun(null);
    try {
      setRun(await api<AgentRun>(`/api/ws/agents/${agent.id}/run`, "POST", { task }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!(await confirm({ title: `Delete ${agent.name}?`, text: "Your files and assistants stay.", action: "Delete agent" }))) return;
    try {
      await api(`/api/ws/agents/${agent.id}`, "DELETE");
      router.replace("/app/agents");
    } catch (e) {
      toast(errorText(e));
    }
  }

  return (
    <>
      <PageTitle title={agent.name} sub={agent.instructions}><Button look="stop" onClick={remove}>Delete agent</Button></PageTitle>
      <form onSubmit={start} noValidate className="panel space-y-5 p-6 sm:p-8">
        <TextArea label="Task" name="task" maxLength={4000} placeholder="Write a short reply to a customer who asks for the price of cleaning." error={error} />
        <Button type="submit" busy={busy}>Run task</Button>
      </form>
      <div aria-live="polite" className="mt-6">
        {busy && <p className="flex items-center gap-3 text-soft"><Spinner className="text-leaf" />Working on it. This can take a minute.</p>}
        {run && (
          <section className="panel enter grid gap-8 p-6 sm:p-8 lg:grid-cols-[2fr_1fr]">
            <div><h2 className="title text-2xl">Result</h2><p className="mt-3 whitespace-pre-line [overflow-wrap:anywhere]">{run.answer}</p><Notice className="mt-6" title="Check it before you use it">An agent never sends or publishes anything.</Notice></div>
            <div>
              <h3 className="text-lg">What it did</h3>
              <ol className="mt-3 divide-y divide-line border-t border-line">{run.steps.map((s, i) => { const [title, text] = describeStep(s); return <li key={i} className="py-3"><p className="font-semibold">{title}</p><p className="text-[0.94rem] text-soft [overflow-wrap:anywhere]">{text}</p></li>; })}</ol>
              <p className="text-[0.94rem] text-soft">Took {(run.latency_ms / 1000).toFixed(1)} seconds.</p>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
