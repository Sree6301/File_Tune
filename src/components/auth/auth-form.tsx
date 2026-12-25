"use client";

import { GoogleLogoIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { SecretField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText, getToken, setToken } from "@/lib/api";
import { askGoogle, loadGoogle } from "@/lib/google";
import { safeNext } from "@/lib/session";

type Session = { token: string };
type Errors = { email?: string; password?: string; form?: string };

const COPY = {
  login: { title: "Sign in", button: "Sign in", other: "New to Kaveri?", otherLink: "Create an account", otherHref: "/signup" },
  signup: { title: "Create your account", button: "Create account", other: "Already have an account?", otherLink: "Sign in", otherHref: "/login" },
} as const;

const EMAIL = /^\S+@\S+\.\S+$/;

const never = () => () => {};

export function AuthForm({ mode }: { mode: keyof typeof COPY }) {
  const creating = mode === "signup";
  const copy = COPY[mode];
  const router = useRouter();
  // Read in the browser, so the form itself is part of the static page.
  const search = useSyncExternalStore(never, () => window.location.search, () => "");
  const asked = new URLSearchParams(search).get("next");
  const next = safeNext(asked);
  const [googleId, setGoogleId] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getToken()) router.replace(next);
  }, [router, next]);

  useEffect(() => {
    let current = true;
    api<{ google_enabled: boolean; google_client_id: string }>("/api/v3/auth/config")
      .then((config) => {
        if (!current || !config.google_enabled) return;
        setGoogleId(config.google_client_id);
        loadGoogle();
      })
      .catch(() => {}); // Email sign-in still works, and reports its own errors.
    return () => {
      current = false;
    };
  }, []);

  const mustAgree = () => {
    if (!creating || agreed) return false;
    setErrors({ form: "Tick the box to confirm your age and the privacy policy." });
    return true;
  };

  async function withGoogle() {
    if (mustAgree()) return;
    try {
      const token = await askGoogle(googleId);
      setToken((await api<Session>("/api/v3/auth/google", "POST", { token, token_type: "access_token" })).token);
      router.replace(next);
    } catch (e) {
      setErrors({ form: errorText(e) });
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const found: Errors = {};
    if (!EMAIL.test(email)) found.email = "Enter a full email address, like name@example.com.";
    if (password.length < 8 || password.length > 128) found.password = "The password needs 8 to 128 characters.";
    setErrors(found);
    if (found.email || found.password || mustAgree()) return;
    setBusy(true);
    try {
      setToken((await api<Session>(`/api/v3/auth/${creating ? "register" : "login"}`, "POST", { email, password })).token);
      router.replace(next);
    } catch (err) {
      setErrors({ form: errorText(err) });
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="display text-5xl">{copy.title}</h1>
      <form onSubmit={submit} noValidate className="mt-9 space-y-5">
        <TextField label="Email" name="email" type="email" autoComplete="email" error={errors.email} />
        <SecretField label="Password" name="password" maxLength={128} hint={creating ? "At least 8 characters." : undefined} error={errors.password} />
        {creating && (
          <label className="flex gap-3">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 size-5 shrink-0" />
            <span>I am 18 or older and agree to the <Link className="link" href="/terms">terms</Link> and <Link className="link" href="/privacy">privacy policy</Link>.</span>
          </label>
        )}
        {errors.form && <Notice kind="bad" title={errors.form} />}
        <Button type="submit" busy={busy} className="w-full">{copy.button}</Button>
        {googleId && <Button look="line" onClick={withGoogle} className="w-full"><GoogleLogoIcon aria-hidden size={20} weight="bold" />Continue with Google</Button>}
      </form>
      <div className="mt-8 space-y-2 text-soft">
        {!creating && <p><Link className="link" href="/reset-password">Forgot your password?</Link></p>}
        <p>{copy.other} <Link className="link" href={asked ? `${copy.otherHref}?next=${encodeURIComponent(next)}` : copy.otherHref}>{copy.otherLink}</Link></p>
      </div>
    </>
  );
}
