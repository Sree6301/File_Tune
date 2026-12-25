"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AccountKey } from "@/components/app/account-keys";
import { Loaded, PageTitle } from "@/components/app/parts";
import { useAccount } from "@/components/app/shell";
import { Button } from "@/components/ui/button";
import { useFeedback } from "@/components/ui/feedback";
import { SecretField, Select, TextField } from "@/components/ui/field";
import { Notice, Tag } from "@/components/ui/notice";
import { api, errorText, leave } from "@/lib/api";
import type { KaggleUsage, Provider, Vault } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

type Connections = { vault: Vault; providers: Record<string, Provider> };
const load = async (): Promise<Connections> => {
  const [vault, p] = await Promise.all([api<Vault>("/api/v3/vault/status"), api<{ providers: Record<string, Provider> }>("/api/ws/providers")]);
  return { vault, providers: p.providers };
};

export default function SettingsScreen() {
  const connections = useResource(load, []);
  const { setVault } = useAccount();
  const changed = (vault: Vault) => {
    setVault(vault);
    void connections.reload();
  };
  const loaded = connections.data !== null;
  useEffect(() => {
    if (loaded && window.location.hash === "#connections") document.getElementById("connections")?.scrollIntoView();
  }, [loaded]);

  return (
    <>
      <PageTitle title="Settings" />
      <div className="space-y-12">
        <Profile />
        <section id="connections" className="scroll-mt-24">
          <h2 className="title text-3xl">Connections</h2>
          <p className="mt-2 mb-6 max-w-[62ch] text-soft">Keys are checked first, then stored encrypted, and never shown again.</p>
          <Loaded resource={connections}>
            {({ vault, providers }) => (
              <div className="grid items-start gap-6 lg:grid-cols-2">
                <LanguageModel vault={vault} providers={providers} reload={connections.reload} />
                <div className="space-y-6">
                  <AccountKey id="huggingface" entry={vault.huggingface} onChange={changed} canDisconnect />
                  <AccountKey id="kaggle" entry={vault.kaggle} onChange={changed} canDisconnect><KaggleHours /></AccountKey>
                </div>
              </div>
            )}
          </Loaded>
        </section>
        <DeleteAccount />
      </div>
    </>
  );
}

function KaggleHours() {
  const { data } = useResource(() => api<KaggleUsage>("/api/train/kaggle-usage"), []);
  if (!data?.available) return null;
  return <div><p className="mb-2 text-soft tabular-nums">{data.left_hours} of {data.total_hours} free GPU hours left this week</p><progress aria-label="Kaggle GPU hours used" max={data.total_hours} value={data.used_hours} /></div>;
}

function Profile() {
  const { user, usage, refresh } = useAccount();
  const { toast } = useFeedback();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const display_name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
    if (display_name.length < 2) return setError("Use at least 2 characters.");
    setBusy(true);
    setError("");
    try {
      await api("/api/v3/auth/profile", "PATCH", { display_name });
      refresh();
      toast("Name saved.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
      <form key={user?.org} onSubmit={save} noValidate className="space-y-5">
        <TextField label="Your name or business" name="name" maxLength={80} defaultValue={user?.org} error={error} />
        <Button type="submit" look="line" busy={busy}>Save name</Button>
      </form>
      <dl className="space-y-4">
        <div><dt className="text-soft">Signed in as</dt><dd className="font-semibold [overflow-wrap:anywhere]">{user?.email ?? " "}</dd></div>
        {usage && <div><dt className="mb-1 text-soft">Questions this month</dt><dd><span className="font-semibold tabular-nums">{usage.used.toLocaleString("en-IN")} of {usage.limit.toLocaleString("en-IN")}</span><progress className="mt-2" aria-label="Questions used" max={usage.limit} value={usage.used} /></dd></div>}
      </dl>
    </section>
  );
}

function Card({ title, about, connected, children }: { title: string; about: ReactNode; connected: boolean; children: ReactNode }) {
  return (
    <div className="panel space-y-5 p-6 sm:p-7">
      <div><div className="flex items-center justify-between gap-3"><h3 className="title text-2xl">{title}</h3>{connected && <Tag kind="good">Connected</Tag>}</div><p className="mt-1 text-soft">{about}</p></div>
      {children}
    </div>
  );
}

/** Shared by every connection form: reads the fields, checks none is empty, sends them once. */
function useConnect(reload: () => Promise<void>) {
  const { toast } = useFeedback();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const connect = (path: string, extra: object = {}) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    if (Object.values(fields).some((v) => !v)) return setError("Fill in every box.");
    setBusy(true);
    setError("");
    try {
      await api(path, "POST", { ...extra, ...fields });
      toast("Connected.");
      await reload();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  const disconnect = async (path: string) => {
    try {
      await api(path, "DELETE");
      await reload();
    } catch (e) {
      toast(errorText(e));
    }
  };
  return { connect, disconnect, error, busy };
}

const PROVIDERS = { anthropic: { name: "Anthropic", keys: "https://platform.claude.com/settings/keys" }, openai: { name: "OpenAI", keys: "https://platform.openai.com/api-keys" } };
type ProviderId = keyof typeof PROVIDERS;

/** Hugging Face runs language models as soon as it is connected. It can be switched off, or another provider added. */
function LanguageModel({ vault, providers, reload }: { vault: Vault; providers: Record<string, Provider>; reload: () => Promise<void> }) {
  const [choice, setChoice] = useState<ProviderId>("anthropic");
  const { toast } = useFeedback();
  const { connect, disconnect, error, busy } = useConnect(reload);
  const ids = Object.keys(PROVIDERS) as ProviderId[];
  const connected = ids.filter((id) => providers[id]?.connected);
  const left = ids.filter((id) => !connected.includes(id));
  const chosen = left.includes(choice) ? choice : left[0];
  const useAccount = () => api("/api/ws/providers/hf/use-account", "POST").then(reload).catch((e: unknown) => toast(errorText(e)));
  return (
    <Card title="Language model" about="Writes for your agents, and for assistants that answer in full sentences. The provider counts the use on your own account." connected={connected.length > 0 || Boolean(providers.hf?.connected)}>
      {vault.huggingface.connected && (
        <Line name="Hugging Face" note={providers.hf?.connected ? `On. Uses your account ${vault.huggingface.username}` : vault.huggingface.can_chat === false ? "Your token may not run models yet. See Hugging Face on this page" : "Off for language models"}>
          {vault.huggingface.can_chat === false ? null : providers.hf?.connected ? <Button look="line" onClick={() => disconnect("/api/ws/providers/hf")}>Disconnect</Button> : <Button look="line" onClick={useAccount}>Use it</Button>}
        </Line>
      )}
      {connected.map((id) => <Line key={id} name={PROVIDERS[id].name} note={providers[id]?.default_model ?? ""}><Button look="line" onClick={() => disconnect(`/api/ws/providers/${id}`)}>Disconnect</Button></Line>)}
      {chosen && (
        <form onSubmit={connect("/api/ws/providers/connect", { provider: chosen })} noValidate className="space-y-4">
          <Select label="Add another provider" value={chosen} onChange={(e) => setChoice(e.target.value as ProviderId)}>{left.map((id) => <option key={id} value={id}>{PROVIDERS[id].name}</option>)}</Select>
          <SecretField key={chosen} label="API key" name="api_key" />
          {error && <Notice kind="bad" title="Not connected">{error}</Notice>}
          <div className="flex flex-wrap items-center gap-4"><Button type="submit" look="line" busy={busy}>Connect</Button><a className="link" href={PROVIDERS[chosen].keys} target="_blank" rel="noopener">Create a key</a></div>
        </form>
      )}
    </Card>
  );
}

const Line = ({ name, note, children }: { name: string; note: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"><p><strong>{name}</strong><span className="block text-[0.94rem] text-soft [overflow-wrap:anywhere]">{note}</span></p>{children}</div>
);

function DeleteAccount() {
  const { confirm, toast } = useFeedback();
  async function remove() {
    if (!(await confirm({ title: "Delete your account?", text: "Your assistants, files, questions, data and models are removed for good. Chats on your websites stop at once. This cannot be undone.", action: "Delete everything" }))) return;
    try {
      await api("/api/v3/auth/account", "DELETE");
      leave();
    } catch (e) {
      toast(errorText(e));
    }
  }
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
      <div><h2 className="title text-2xl">Delete account</h2><p className="mt-1 text-soft">Removes everything you added to Kaveri.</p></div>
      <Button look="stop" onClick={remove}>Delete account</Button>
    </section>
  );
}
