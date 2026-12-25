"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";

export function UnsubscribeForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    setBusy(true);
    setError("");
    try {
      await api("/api/public/unsubscribe", "POST", { email });
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Notice kind="good" title="You are unsubscribed">You will still get messages about your account and security.</Notice>;
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <TextField label="Email address" name="email" type="email" autoComplete="email" error={error} />
      <Button type="submit" busy={busy}>Unsubscribe</Button>
    </form>
  );
}
