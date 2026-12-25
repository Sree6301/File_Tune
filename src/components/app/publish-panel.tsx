"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { useFeedback } from "@/components/ui/feedback";
import { TextArea, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { api, errorText } from "@/lib/api";
import { plural } from "@/lib/format";
import type { AssistantView, Deploy } from "@/lib/types";
import { closeWidget, openWidget, readLook, saveLook, widgetCode, type WidgetLook } from "@/lib/widget";

type Props = { assistant: AssistantView; reload: () => Promise<void> };

export function PublishPanel({ assistant, reload }: Props) {
  const { toast } = useFeedback();
  if (assistant.live) return <LivePanel key={assistant.live.id} assistant={assistant} live={assistant.live} reload={reload} />;

  async function publish() {
    try {
      await api("/api/ws/deploys", "POST", { assistant_id: assistant.id });
      await reload();
      toast("Published.");
    } catch (e) {
      toast(errorText(e));
    }
  }

  if (!assistant.ready) return <Notice title="Add a file first">An assistant needs at least one readable file before you can publish it.</Notice>;
  return (
    <section className="panel p-7 sm:p-9">
      <h2 className="title text-3xl">Ready to publish</h2>
      <p className="mt-3 max-w-[60ch]">{plural(assistant.ready, "file")} ready. You get one line of code for your website and a key for your own app.</p>
      <p className="mt-3 max-w-[60ch] text-soft">Anyone who visits your website can then ask about what is in these files. Do not publish files with private information.</p>
      <Button className="mt-7" onClick={publish}>Publish</Button>
    </section>
  );
}

function LivePanel({ assistant, live, reload }: Props & { live: Deploy }) {
  const { toast, confirm } = useFeedback();
  const [look, setLook] = useState<WidgetLook>(() => readLook(live.id));
  const [phoneError, setPhoneError] = useState("");
  const hasKey = live.api_key.startsWith("kv_");
  useEffect(() => closeWidget, []);

  function updateLook(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const whatsapp = text("whatsapp").replace(/\D/g, "");
    if (whatsapp && (whatsapp.length < 11 || whatsapp.length > 15)) return setPhoneError("Include the country code, like 91 98765 43210.");
    setPhoneError("");
    const next = { color: text("color"), welcome: text("welcome"), whatsapp, questions: text("questions").split("\n").map((q) => q.replaceAll("|", " ").trim()).filter(Boolean).slice(0, 4).join("|") };
    setLook(next);
    toast(saveLook(live.id, next) ? "Code updated. Copy it again and replace the old line on your website." : "Code updated, but this browser will not remember it.");
  }

  async function saveOrigins(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const allowed_origins = String(new FormData(e.currentTarget).get("origins") ?? "").trim();
    try {
      await api(`/api/ws/deploys/${live.id}/security`, "POST", { allowed_origins });
      await reload();
      toast("Websites saved.");
    } catch (err) {
      toast(errorText(err));
    }
  }

  async function takeOffline() {
    if (!(await confirm({ title: `Take ${assistant.name} offline?`, text: "The chat stops at once and its question history is removed. To go live again you will need to paste new code.", action: "Take offline" }))) return;
    try {
      await api(`/api/ws/deploys/${live.id}`, "DELETE");
      closeWidget();
      await reload();
      toast("It is offline.");
    } catch (e) {
      toast(errorText(e));
    }
  }

  const request = `curl -X POST "${window.location.origin}/api/v1/chat" \\\n  -H "X-API-Key: ${hasKey ? live.api_key : "YOUR_KEY"}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"message": "Hello"}'`;

  return (
    <div className="space-y-6">
      <section className="panel p-6 sm:p-8">
        <h2 className="title text-2xl">On your website</h2>
        {hasKey ? (
          <>
            <p className="mt-2 mb-4 text-soft">Paste this before <code className="font-mono text-[0.9em]">&lt;/body&gt;</code> on every page that should have the chat. Save a copy of the key.</p>
            <CodeBlock code={widgetCode(assistant, live, look)} />
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <Button look="line" onClick={() => openWidget(assistant, live, look).catch((e: unknown) => toast(errorText(e)))}>Try it like a visitor</Button>
              <span className="text-[0.94rem] text-soft">Counts toward your monthly questions.</span>
            </div>
          </>
        ) : (
          <Notice kind="warn" title="The code cannot be shown again" className="mt-4">Only a scrambled copy of the key is stored. The chat on your website keeps working. For new code, take this assistant offline and publish it again.</Notice>
        )}
      </section>

      {hasKey && (
        <form onSubmit={updateLook} noValidate className="panel space-y-5 p-6 sm:p-8">
          <h2 className="title text-2xl">How the chat looks</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Colour" name="color" type="color" className="[&_input]:w-24 [&_input]:p-1.5" defaultValue={look.color} />
            <TextField label="WhatsApp number for more help" name="whatsapp" inputMode="tel" maxLength={20} placeholder="91 98765 43210" defaultValue={look.whatsapp} error={phoneError} hint="Shown when your files have no answer." />
          </div>
          <TextField label="First message" name="welcome" maxLength={160} placeholder="Hello. Ask me a question." defaultValue={look.welcome} />
          <TextArea label="Starter questions" name="questions" maxLength={400} hint="One on each line, up to 4." defaultValue={look.questions.replaceAll("|", "\n")} />
          <Button type="submit" look="line">Update code</Button>
        </form>
      )}

      <form onSubmit={saveOrigins} className="panel p-6 sm:p-8">
        <h2 className="title mb-5 text-2xl">Who may use it</h2>
        <TextField label="Allowed websites" name="origins" placeholder="example.com, shop.example.com" defaultValue={live.allowed_origins} hint="Separate with commas. Empty means any website." />
        <Button type="submit" look="line" className="mt-5">Save websites</Button>
      </form>

      <section className="panel p-6 sm:p-8">
        <h2 className="title mb-2 text-2xl">From your own app</h2>
        <p className="mb-4 text-soft">The <a className="link" href="/docs" target="_blank">developer page</a> explains the reply and errors.</p>
        <CodeBlock code={request} label="Copy request" />
      </section>

      <section className="panel flex flex-wrap items-center justify-between gap-4 p-6 sm:px-8">
        <div><h2 className="title text-2xl">Take offline</h2><p className="mt-1 text-soft">The website chat and API stop at once.</p></div>
        <Button look="stop" onClick={takeOffline}>Take offline</Button>
      </section>
    </div>
  );
}
