"use client";

import { useState, type ButtonHTMLAttributes, type MouseEvent } from "react";

type Look = "main" | "line" | "quiet" | "stop";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  look?: Look;
  /** Shows the busy state when the parent controls it, for example during a form submit. */
  busy?: boolean;
  /** May return a promise; the button stays busy until it settles. */
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
};

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`} />;
}

export function Button({ look = "main", busy = false, onClick, className = "", children, disabled, type = "button", ...rest }: Props) {
  const [working, setWorking] = useState(false);
  const isBusy = busy || working;

  async function handleClick(e: MouseEvent<HTMLButtonElement>) {
    const result = onClick?.(e);
    if (!(result instanceof Promise)) return;
    setWorking(true);
    try {
      await result;
    } finally {
      setWorking(false);
    }
  }

  return (
    <button {...rest} type={type} disabled={disabled || isBusy} aria-busy={isBusy || undefined} onClick={handleClick} className={`btn btn-${look} ${className}`}>
      {isBusy && <Spinner />}
      {children}
    </button>
  );
}
