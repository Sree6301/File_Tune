"use client";

import { ListIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/logo";
import { useSignedIn } from "@/lib/session";

const LINKS = [
  { href: "/#how", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  { href: "/learn", label: "Guides" },
  { href: "/docs", label: "Developers" },
];

export function SiteHeader() {
  const path = usePathname();
  const signedIn = useSignedIn();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const links = LINKS.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={path.startsWith(href) ? "page" : undefined}
      className="rounded-sm py-2 font-medium underline-offset-8 decoration-2 hover:underline aria-[current=page]:underline"
    >
      {label}
    </Link>
  ));
  const actions = signedIn ? (
    <Link href="/app" className="btn btn-main">Open dashboard</Link>
  ) : (
    <>
      <Link href="/login" className="btn btn-quiet text-ink">Sign in</Link>
      <Link href="/signup" className="btn btn-main">Start free</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="wrap flex h-[72px] items-center gap-10">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-8 pt-0.5 md:flex">{links}</nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">{actions}</div>
        <button type="button" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)} className="-mr-2 ml-auto grid size-11 place-items-center md:hidden">
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          {open ? <XIcon size={26} /> : <ListIcon size={26} />}
        </button>
      </div>
      {open && (
        <div id="mobile-menu" className="enter wrap flex flex-col gap-1 border-t border-line pt-3 pb-6 text-xl md:hidden">
          <nav aria-label="Main" className="flex flex-col">{links}</nav>
          <div className="mt-4 flex gap-3 text-base [&>a]:flex-1 [&>.btn-quiet]:border-edge">{actions}</div>
        </div>
      )}
    </header>
  );
}
