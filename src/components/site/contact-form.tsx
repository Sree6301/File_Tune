"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Select, TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";

const TOPICS = [
  ["support", "Help with the product"],
  ["data_deletion", "Delete my data"],
  ["privacy_access", "See or correct my data"],
  ["grievance", "Complaint to the Grievance Officer"],
  ["security", "Report a security problem"],
] as const;

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    if (!text("name") || !text("email")) return setError("Fill in your name and email address.");
    if (text("message").length < 10) return setError("Write a little more, at least 10 characters.");
    if (!form.get("consent")) return setError("Tick the box so we may use these details to reply to you.");
    setError("");
    setBusy(true);
    try {
      const r = await api<{ ticket_id: string }>("/api/public/contact", "POST", {
        name: text("name"), email: text("email"), category: text("category"), message: text("message"), consent: true,
      });
      setTicket(r.ticket_id);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  if (ticket) {
    return (
      <Notice kind="good" title="We have your message">
        Your reference is <strong className="text-ink">{ticket}</strong>. We aim to reply within 7 working days.
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" name="name" maxLength={120} autoComplete="name" />
        <TextField label="Email" name="email" type="email" maxLength={200} autoComplete="email" />
      </div>
      <Select label="What is it about?" name="category">{TOPICS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select>
      <TextArea label="Message" name="message" maxLength={3000} rows={6} />
      <label className="flex gap-3">
        <input type="checkbox" name="consent" className="mt-1 size-5 shrink-0" />
        <span>I am 18 or older and agree that Kaveri AI Tech uses these details to handle my request, as described in the <a className="link" href="/privacy">privacy policy</a>.</span>
      </label>
      {error && <Notice kind="bad" title={error} />}
      <Button type="submit" busy={busy}>Send message</Button>
    </form>
  );
}
