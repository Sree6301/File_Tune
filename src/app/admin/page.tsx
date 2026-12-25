"use client";

import { useCallback, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Facts, Loaded, PageTitle } from "@/components/app/parts";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { SecretField } from "@/components/ui/field";
import { Logo } from "@/components/ui/logo";
import { Notice, Tag } from "@/components/ui/notice";
import { openOwner, ownerCsv, ownerGet, readOwner, writeOwner, type OwnerEvent, type OwnerMessage, type OwnerRun, type OwnerUser, type Overview } from "@/lib/admin";
import { ApiError, errorText, getToken } from "@/lib/api";
import { plural, shortModel, when } from "@/lib/format";
import { RUN_STATUS } from "@/lib/training";
import { useResource } from "@/lib/use-resource";

const never = () => () => {};
type Tab = "users" | "messages" | "runs" | "activity";
const TABS: [Tab, string][] = [["users", "Customers"], ["messages", "Messages"], ["runs", "Trainings"], ["activity", "Activity"]];
const EXPORTS: Partial<Record<Tab, string>> = { users: "users", messages: "feedback", runs: "runs" };

export default function OwnerScreen() {
  const mounted = useSyncExternalStore(never, () => true, () => false);
  const [session, setSession] = useState<string | null>(null);
  if (!mounted) return null;
  const token = session ?? readOwner();
  const change = (next: string) => {
    writeOwner(next);
    setSession(next);
  };
  return token ? <Console session={token} onEnd={() => change("")} /> : <SignIn onOpen={change} />;
}

function SignIn({ onOpen }: { onOpen: (token: string) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function open(adminToken: string) {
    setBusy(true);
    setError("");
    try {
      onOpen(await openOwner(adminToken));
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("token") ?? "").trim();
    if (!value) return setError("Paste the owner token first.");
    void open(value);
  };
  return (
    <main id="main" className="mx-auto max-w-md px-5 py-20">
      <Logo />
      <h1 className="title mt-10 text-4xl">Owner sign-in</h1>
      <p className="mt-3 text-soft">For the person who runs this website. The token is the KAVERI_ADMIN_TOKEN value on your server.</p>
      <form onSubmit={submit} noValidate className="mt-8 space-y-5"><SecretField label="Owner token" name="token" error={error} /><Button type="submit" busy={busy} className="w-full">Open</Button></form>
      {getToken() && <Button look="quiet" className="mt-4 w-full" onClick={() => open("")}>Use my signed-in account</Button>}
    </main>
  );
}

function Console({ session, onEnd }: { session: string; onEnd: () => void }) {
  const { toast } = useFeedback();
  const [tab, setTab] = useState<Tab>("users");
  const get = useCallback(async <T,>(path: string): Promise<T> => {
    try {
      return await ownerGet<T>(session, path);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onEnd();
      throw e;
    }
  }, [session, onEnd]);
  const overview = useResource(() => get<Overview>("/overview"), [session]);
  const file = EXPORTS[tab];

  return (
    <>
      <header className="border-b border-line bg-paper"><div className="wrap flex h-18 items-center justify-between"><Logo /><Button look="line" onClick={onEnd}>Close</Button></div></header>
      <main id="main" className="wrap py-10">
        <PageTitle title="Your business" />
        <Loaded resource={overview}>
          {({ kpis, storage_mode, storage_detail }) => (
            <div className="space-y-6">
              {storage_mode.startsWith("sqlite") && <Notice kind="warn" title="Customer data is not in Supabase">{storage_detail || "It is stored on the server itself."} On a free Render server this data is lost at every restart.</Notice>}
              <Facts items={[
                { label: "Customers", value: kpis.users_total, note: `${kpis.users_new_7d} new, ${kpis.users_active_7d} active this week` },
                { label: "Assistants", value: kpis.assistants, note: `${kpis.deployments} live, ${plural(kpis.documents, "file")}` },
                { label: "Trainings", value: kpis.runs_total, note: `${kpis.runs_completed} finished, ${kpis.runs_failed} failed` },
                { label: "Messages", value: kpis.feedback_total, note: `${kpis.feedback_open_7d} this week` },
              ]} />
            </div>
          )}
        </Loaded>
        <div className="mt-10 mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">{TABS.map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className="min-h-10 rounded-md border border-edge bg-paper px-4 pt-1.5 pb-1 font-medium transition-colors hover:border-ink aria-pressed:border-leaf aria-pressed:bg-leaf aria-pressed:text-white">{label}</button>)}</div>
          {file && <Button look="line" onClick={() => ownerCsv(session, file).catch((e: unknown) => toast(errorText(e)))}>Download CSV</Button>}
        </div>
        <Records key={tab} tab={tab} get={get} />
      </main>
    </>
  );
}

type Row = { key: string; cells: ReactNode[] };
type Get = <T>(path: string) => Promise<T>;
const HEADS: Record<Tab, string[]> = {
  users: ["Customer", "Joined", "Last active", "Assistants", "Files", "Trainings"],
  messages: ["From", "Message", "Received"],
  runs: ["Model", "Customer", "Started", "Status"],
  activity: ["When", "Customer", "What happened"],
};
const none = "Never";

const ROWS: Record<Tab, (get: Get) => Promise<Row[]>> = {
  users: async (get) => (await get<{ users: OwnerUser[] }>("/users?limit=500")).users.map((u) => ({ key: u.email, cells: [<><strong>{u.org || u.email}</strong>{u.org && <span className="block text-soft">{u.email}</span>}</>, when(u.created_at), when(u.last_activity) || none, u.counts.assistants ?? 0, u.counts.documents ?? 0, u.counts.training_runs ?? 0] })),
  messages: async (get) => (await get<{ feedback: OwnerMessage[] }>("/feedback")).feedback.map((f) => ({ key: f.id, cells: [f.owner_email || "Visitor", <span key="m" className="whitespace-pre-line">{f.message}</span>, when(f.created_at)] })),
  runs: async (get) => (await get<{ runs: OwnerRun[] }>("/runs")).runs.map((r) => ({ key: r.id, cells: [<><strong>{r.output_model_name}</strong><span className="block text-soft">{shortModel(r.base_model_id)}</span></>, r.owner_email, when(r.created_at), <><Tag kind={RUN_STATUS[r.status]?.kind}>{RUN_STATUS[r.status]?.label ?? r.status}</Tag>{r.error_message && <span className="mt-1 block text-soft">{r.error_message}</span>}</>] })),
  activity: async (get) => (await get<{ activity: OwnerEvent[] }>("/activity")).activity.map((a, i) => ({ key: `${a.time}-${i}`, cells: [when(a.time), a.email, <>{a.action}{a.detail && <span className="block text-soft">{a.detail}</span>}</>] })),
};

function Records({ tab, get }: { tab: Tab; get: Get }) {
  const rows = useResource(() => ROWS[tab](get), [tab]);
  return (
    <Loaded resource={rows}>
      {(list) => list.length ? (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[0.97rem]">
            <thead><tr className="border-b border-line text-soft">{HEADS[tab].map((h) => <th key={h} scope="col" className="px-5 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">{list.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} className="px-5 py-3 align-top tabular-nums [overflow-wrap:anywhere]">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      ) : <p className="panel p-6 text-soft">Nothing here yet.</p>}
    </Loaded>
  );
}
