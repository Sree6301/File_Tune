"use client";

import { useState, type FormEvent } from "react";
import { Button, Spinner } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { errorText } from "@/lib/api";
import { plural } from "@/lib/format";
import { addWebsite, uploadDocument } from "@/lib/workspace";
import { FileDrop, tooLarge } from "./file-drop";

type Line = { key: string; kind: "busy" | "good" | "warn" | "bad"; title: string; text: string };

/**
 * Adds files or website pages. `getKb` returns where to put them, creating the assistant
 * on first use, and `onAdded` runs once at the end when at least one item was read.
 */
export function AddContent({ getKb, onAdded }: { getKb: (name: string) => Promise<string>; onAdded: () => void }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const report = (line: Line) => setLines((all) => [...all.filter((x) => x.key !== line.key), line]);

  async function upload(files: File[]) {
    setBusy(true);
    setLines([]);
    let added = 0;
    for (const [i, file] of files.entries()) {
      const key = `${i}-${file.name}`;
      const size = tooLarge(file);
      if (size) {
        report({ key, kind: "bad", title: `${file.name} is too large`, text: size });
        continue;
      }
      report({ key, kind: "busy", title: `Reading ${file.name}`, text: "Long PDFs can take up to a minute." });
      try {
        const r = await uploadDocument(await getKb(file.name), file);
        added++;
        report(
          r.cloud_saved === false
            ? { key, kind: "warn", title: `${file.name} was read but not saved`, text: "Sign out, sign in again, then add it once more." }
            : { key, kind: "good", title: `${file.name} is ready`, text: r.pii_redacted ? `${plural(r.pii_redacted, "personal detail")} masked before saving.` : "" },
        );
      } catch (e) {
        report({ key, kind: "bad", title: `${file.name} was not added`, text: errorText(e) });
      }
    }
    setBusy(false);
    if (added) onAdded();
  }

  async function readSite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const url = String(new FormData(form).get("url") ?? "").trim();
    if (!/^(https?:\/\/)?[^\s/]+\.[^\s]+$/.test(url)) return setLines([{ key: "site", kind: "bad", title: "Write a full website address", text: "For example https://example.com" }]);
    setBusy(true);
    setLines([{ key: "site", kind: "busy", title: "Reading the website", text: "" }]);
    try {
      const host = url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0] ?? url;
      const pages = await addWebsite(await getKb(host), url);
      report({ key: "site", kind: "good", title: `${plural(pages, "page")} added`, text: "Add the website again whenever its pages change." });
      form.reset();
      onAdded();
    } catch (err) {
      report({ key: "site", kind: "bad", title: "The website was not added", text: errorText(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <FileDrop title="Choose files or drop them here" multiple busy={busy} onFiles={upload} />
      <div aria-live="polite" className="space-y-3 empty:hidden">
        {lines.map(({ key, kind, title, text }) =>
          kind === "busy" ? (
            <p key={key} className="flex items-center gap-3 rounded-md border border-line bg-paper p-4"><Spinner className="text-leaf" /><span><strong className="font-semibold">{title}</strong> <span className="text-soft">{text}</span></span></p>
          ) : (
            <Notice key={key} kind={kind} title={title}>{text}</Notice>
          ),
        )}
      </div>
      <form onSubmit={readSite} noValidate className="panel p-6">
        <div className="flex flex-wrap items-start gap-3">
          <TextField label="Or read pages from your website" name="url" inputMode="url" autoComplete="off" placeholder="https://example.com" hint="A home page reads up to 5 pages. Any other address reads only that page." className="min-w-60 flex-1" />
          <Button type="submit" look="line" busy={busy} className="mt-[33px]">Read website</Button>
        </div>
      </form>
    </div>
  );
}
