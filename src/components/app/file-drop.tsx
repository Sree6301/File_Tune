"use client";

import { FileArrowUpIcon } from "@phosphor-icons/react";
import { useId, useRef, useState, type DragEvent } from "react";
import { FILE_TYPES, MAX_FILE_BYTES } from "@/lib/site";

export const tooLarge = (file: File): string =>
  file.size > MAX_FILE_BYTES ? `This file is ${(file.size / 1_048_576).toFixed(1)} MB and the limit is 4 MB. Split it, or put it in a .zip file, which is much smaller for tables and text.` : "";

type Props = { title: string; note?: string; multiple?: boolean; busy?: boolean; /** Shows every file in the file window. */ anyType?: boolean; onFiles: (files: File[]) => void };

export function FileDrop({ title, note = "PDF, Word, Excel, CSV or text. Up to 4 MB each.", multiple = false, busy = false, anyType = false, onFiles }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const take = (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, multiple ? undefined : 1);
    if (files.length && !busy) onFiles(files);
    if (input.current) input.current.value = ""; // so the same file can be chosen again
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files);
  };

  return (
    <label
      htmlFor={id}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className={`flex flex-col items-start gap-1 rounded-lg border-2 border-dashed p-7 transition-colors duration-200 has-focus-visible:border-leaf has-focus-visible:bg-leaf-tint sm:p-9 ${busy ? "cursor-wait opacity-60" : "cursor-pointer"} ${over ? "border-leaf bg-leaf-tint" : "border-edge bg-paper hover:border-leaf"}`}
    >
      <input ref={input} id={id} type="file" multiple={multiple} accept={anyType ? undefined : FILE_TYPES} disabled={busy} onChange={(e) => take(e.target.files)} className="sr-only" />
      <FileArrowUpIcon aria-hidden size={36} className="mb-3 text-leaf" />
      <span className="text-xl font-semibold">{title}</span>
      <span className="text-soft">{note}</span>
    </label>
  );
}
