import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";

const FACTS = [
  ["Nothing is public until you publish", "Test every answer first. Only you can see it."],
  ["Personal details are masked", "Aadhaar, PAN and phone numbers are hidden before a file is saved."],
  ["Leave whenever you like", "Delete your account and its files from Settings."],
] as const;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(420px,42%)]">
      <div className="flex flex-col px-5 py-7 sm:px-10 lg:px-14">
        <Logo />
        <main id="main" className="enter my-auto w-full max-w-[430px] self-center py-12">{children}</main>
      </div>
      <aside className="hidden flex-col justify-end bg-leaf-deep p-14 text-white lg:flex">
        <ul className="space-y-8">
          {FACTS.map(([title, text]) => (
            <li key={title}><p className="title text-3xl">{title}</p><p className="mt-2 max-w-[38ch] text-lg text-white/80">{text}</p></li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
