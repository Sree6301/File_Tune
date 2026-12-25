"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SecretField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";

type Result = { kind: "good" | "info"; title: string };

/** One page, two jobs: ask for the email, or set the new password when opened from that email. */
export function ResetForm() {
  const [recovery, setRecovery] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Supabase puts the one-time token after the #, which browsers never send to a server.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get("error_description")) setError("This reset link has expired or was already used. Ask for a new one.");
    if (hash.get("type") === "recovery" && hash.get("access_token")) setRecovery(hash.get("access_token")!);
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
  }, []);

  async function run(work: () => Promise<Result>) {
    setBusy(true);
    setError("");
    try {
      setResult(await work());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function askForLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a full email address, like name@example.com.");
    void run(async () => {
      const r = await api<{ message: string; email_delivery_configured?: boolean }>("/api/v3/auth/forgot-password", "POST", { email });
      return { kind: r.email_delivery_configured === false ? "info" : "good", title: r.message };
    });
  }

  function savePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password") ?? "");
    if (password.length < 8 || password.length > 128) return setError("The password needs 8 to 128 characters.");
    void run(async () => {
      const r = await api<{ message: string }>("/api/v3/auth/reset-password", "POST", { recovery_token: recovery, password });
      return { kind: "good", title: r.message };
    });
  }

  return (
    <>
      <h1 className="display text-5xl">{recovery ? "Choose a new password" : "Reset your password"}</h1>
      <div className="mt-8">
        {result ? (
          <Notice kind={result.kind} title={result.title} />
        ) : recovery ? (
          <form onSubmit={savePassword} noValidate className="space-y-5">
            <SecretField label="New password" name="password" maxLength={128} hint="At least 8 characters." error={error} />
            <Button type="submit" busy={busy} className="w-full">Save password</Button>
          </form>
        ) : (
          <form onSubmit={askForLink} noValidate className="space-y-5">
            <TextField label="Email" name="email" type="email" autoComplete="email" hint="We will send a link to this address." error={error} />
            <Button type="submit" busy={busy} className="w-full">Send reset link</Button>
          </form>
        )}
      </div>
      <p className="mt-8"><Link className="link" href="/login">Back to sign in</Link></p>
    </>
  );
}
