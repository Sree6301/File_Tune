"use client";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Wrap = { label: string; hint?: ReactNode; error?: string; className?: string };

function Frame({ id, label, hint, error, className = "", children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">{label}</label>
      {children}
      {error ? <p id={`${id}-note`} className="mt-1.5 text-stop">{error}</p> : hint ? <p id={`${id}-note`} className="mt-1.5 text-[0.94rem] text-soft">{hint}</p> : null}
    </div>
  );
}

const describe = (id: string, { hint, error }: Pick<Wrap, "hint" | "error">) => ({
  id,
  "aria-describedby": hint || error ? `${id}-note` : undefined,
  "aria-invalid": error ? true : undefined,
});

export function TextField({ label, hint, error, className, ...rest }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <input {...rest} {...describe(id, { hint, error })} className="field" />
    </Frame>
  );
}

export function TextArea({ label, hint, error, className, ...rest }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <textarea {...rest} {...describe(id, { hint, error })} className="field" />
    </Frame>
  );
}

export function Select({ label, hint, error, className, children, ...rest }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <select {...rest} {...describe(id, { hint, error })} className="field">{children}</select>
    </Frame>
  );
}

/** Project rule: secrets use a masked text box, never a browser password box. See CLAUDE.md, section 2.5. */
export function SecretField({ label, hint, error, className, ...rest }: Wrap & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <div className="relative">
        <input
          {...rest}
          {...describe(id, { hint, error })}
          type="text"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          className={`field pr-12 ${shown ? "" : "secret-masked"}`}
        />
        <button
          type="button"
          aria-label={shown ? "Hide" : "Show"}
          aria-pressed={shown}
          onClick={() => setShown(!shown)}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center text-soft hover:text-ink"
        >
          {shown ? <EyeSlashIcon size={20} /> : <EyeIcon size={20} />}
        </button>
      </div>
    </Frame>
  );
}
