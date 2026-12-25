"use client";

import { CheckCircleIcon } from "@phosphor-icons/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { SecretField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import type { Vault, VaultEntry } from "@/lib/types";

const ACCOUNTS = {
  huggingface: {
    name: "Hugging Face", field: "token", label: "Access token", placeholder: "hf_...", link: "https://huggingface.co/settings/tokens/new?tokenType=write",
    about: "Runs language models for your agents and keeps the models you train.",
    help: <>Open the page below, choose the type <strong className="text-ink">Write</strong>, create the token and copy it.</>,
  },
  kaggle: {
    name: "Kaggle", field: "key", label: "API token", placeholder: "KGAT_...", link: "https://www.kaggle.com/settings",
    about: "Lends you a free GPU for training, usually 30 hours a week.",
    help: <>On the page below, under API, choose <strong className="text-ink">Generate new token</strong> and copy it. Your username is found from it. The full text of an old kaggle.json file works too.</>,
  },
} as const;
export type AccountId = keyof typeof ACCOUNTS;

type Props = { id: AccountId; entry: VaultEntry; onChange: (vault: Vault) => void; canDisconnect?: boolean; children?: ReactNode };

/** One account: its key box while it is not connected, and whose account it is afterwards. */
export function AccountKey({ id, entry, onChange, canDisconnect = false, children }: Props) {
  const a = ACCOUNTS[id];
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function connect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get(a.field) ?? "").trim();
    if (!value) return setError(`Paste your ${a.name} ${a.label.toLowerCase()} first.`);
    setBusy(true);
    setError("");
    try {
      onChange(await api<Vault>(`/api/v3/vault/${id}`, "POST", { [a.field]: value }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  async function disconnect() {
    try {
      onChange(await api<Vault>(`/api/v3/vault/${id}`, "DELETE"));
    } catch (err) {
      setError(errorText(err));
    }
  }

  return (
    <section className="panel space-y-5 p-6 sm:p-7">
      <div><h2 className="title text-2xl">{a.name}</h2><p className="mt-1 text-soft">{a.about}</p></div>
      {entry.connected ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2"><CheckCircleIcon aria-hidden size={22} weight="fill" className="text-leaf" />Connected as <strong>{entry.username}</strong></p>
            {canDisconnect && <Button look="line" onClick={disconnect}>Disconnect</Button>}
          </div>
          {children}
        </>
      ) : (
        <form onSubmit={connect} noValidate className="space-y-4">
          <p className="text-soft">{a.help}</p>
          <a className="link inline-block" href={a.link} target="_blank" rel="noopener">Open {a.name}</a>
          <SecretField label={a.label} name={a.field} placeholder={a.placeholder} maxLength={2000} />
          {error && <Notice kind="bad" title="Not connected">{error}</Notice>}
          <Button type="submit" busy={busy}>{busy ? "Checking" : `Connect ${a.name}`}</Button>
        </form>
      )}
      {entry.connected && error && <Notice kind="bad" title="Not disconnected">{error}</Notice>}
    </section>
  );
}
