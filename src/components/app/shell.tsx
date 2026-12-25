"use client";

import {
  ChatsIcon, CreditCardIcon, DesktopTowerIcon, FilesIcon, GearSixIcon, GraduationCapIcon, HouseIcon, ListIcon, ListChecksIcon, QuestionIcon, SignOutIcon, XIcon, type Icon,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { Spinner } from "@/components/ui/button";
import { api, getToken, isLocalSite, leave, onSessionChange } from "@/lib/api";
import { bothConnected, loadVault } from "@/lib/training";
import type { Usage, User, Vault } from "@/lib/types";

type Account = { user: User | null; usage: Usage | null; vault: Vault | null; refresh: () => void; setVault: (vault: Vault) => void };
const AccountContext = createContext<Account>({ user: null, usage: null, vault: null, refresh: () => {}, setVault: () => {} });
export const useAccount = () => use(AccountContext);

type Item = { href: string; label: string; icon: Icon };
const WORK: Item[] = [
  { href: "/app", label: "Home", icon: HouseIcon },
  { href: "/app/assistants", label: "Assistants", icon: ChatsIcon },
  { href: "/app/questions", label: "Questions", icon: QuestionIcon },
  { href: "/app/documents", label: "Files", icon: FilesIcon },
];
const BUILD: Item[] = [
  { href: "/app/training", label: "Training", icon: GraduationCapIcon },
  { href: "/app/agents", label: "Agents", icon: ListChecksIcon },
];
const COMPUTER: Item = { href: "/app/computer", label: "This computer", icon: DesktopTowerIcon };

const never = () => () => {};

async function signOut() {
  await api("/api/v3/auth/logout", "POST").catch(() => {}); // the local session ends either way
  leave();
}

/** Connecting both accounts comes before everything else. Settings and the plan stay open. */
const OPEN_WITHOUT_KEYS = ["/app/connect", "/app/settings", "/app/plan"];

function Sidebar({ onNavigate, id }: { onNavigate?: () => void; id: string }) {
  const path = usePathname();
  const { user, usage } = useAccount();
  const local = useSyncExternalStore(never, isLocalSite, () => false);
  const isActive = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

  const list = (items: Item[]) => (
    <ul className="space-y-0.5">
      {items.map(({ href, label, icon: Glyph }) => (
        <li key={href} className="relative">
          {isActive(href) && <motion.span layoutId={`active-${id}`} transition={{ type: "spring", bounce: 0.15, duration: 0.45 }} className="absolute inset-0 rounded-md bg-leaf-tint" />}
          <Link href={href} onClick={onNavigate} aria-current={isActive(href) ? "page" : undefined}
            className="relative flex min-h-11 items-center gap-3 rounded-md px-3 font-medium text-soft transition-colors hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-leaf-deep">
            <Glyph aria-hidden size={22} weight={isActive(href) ? "fill" : "regular"} />
            <span className="pt-0.5">{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pt-6 pb-5">
      <Logo href="/app" className="px-2" />
      <nav aria-label="Dashboard" className="mt-8 space-y-6">
        {list(WORK)}
        <div>
          <h2 className="mb-1 px-3 text-[0.94rem] font-medium text-soft">For builders</h2>
          {list(local ? [...BUILD, COMPUTER] : BUILD)}
        </div>
      </nav>
      <div className="mt-auto space-y-4 pt-8">
        {usage && (
          <div className="px-3">
            <p className="mb-2 text-[0.94rem] text-soft tabular-nums">{usage.used.toLocaleString("en-IN")} of {usage.limit.toLocaleString("en-IN")} questions used</p>
            <progress max={usage.limit} value={usage.used} aria-label="Questions used this month" />
          </div>
        )}
        {list([{ href: "/app/plan", label: "Plan", icon: CreditCardIcon }, { href: "/app/settings", label: "Settings", icon: GearSixIcon }])}
        <div className="flex items-center gap-2 border-t border-line pt-4 pl-3">
          <p className="min-w-0 flex-1 truncate text-[0.94rem]" title={user?.email}>{user?.org || user?.email || " "}</p>
          <button type="button" onClick={signOut} aria-label="Sign out" title="Sign out" className="grid size-11 shrink-0 place-items-center rounded-md text-soft hover:bg-mist hover:text-ink"><SignOutIcon size={20} /></button>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const token = useSyncExternalStore(onSessionChange, getToken, () => null);
  const [account, setAccount] = useState<Pick<Account, "user" | "usage">>({ user: null, usage: null });
  const [vault, setVault] = useState<Vault | null>(null);
  const [unknown, setUnknown] = useState(false);
  const [menu, setMenu] = useState(false);

  const refresh = useCallback(() => {
    if (!getToken()) return;
    // The page itself reports connection problems; the sidebar only leaves these details out.
    void Promise.allSettled([api<{ user: User }>("/api/v3/auth/me"), api<{ usage: Usage }>("/api/ws/usage")]).then(([me, use]) =>
      setAccount({ user: me.status === "fulfilled" ? me.value.user : null, usage: use.status === "fulfilled" ? use.value.usage : null }),
    );
  }, []);

  useEffect(() => {
    if (token === "") router.replace(path === "/app" ? "/login" : `/login?next=${encodeURIComponent(path)}`);
    else if (token) refresh();
    // `path` is only read when signing in is needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, router, refresh]);

  useEffect(() => {
    if (!token) return;
    // When this cannot be loaded, the page itself shows what is wrong.
    loadVault().then(setVault).catch(() => setUnknown(true));
  }, [token]);
  const needsKeys = vault !== null && !bothConnected(vault) && !OPEN_WITHOUT_KEYS.includes(path);
  useEffect(() => {
    if (needsKeys) router.replace("/app/connect");
  }, [needsKeys, router]);

  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [path]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);

  if (!token || needsKeys || (!vault && !unknown)) return <div role="status" className="grid min-h-dvh place-items-center text-leaf"><Spinner className="size-7" /><span className="sr-only">Opening your dashboard</span></div>;

  const context = { ...account, vault, refresh, setVault };
  if (path === "/app/connect") {
    return (
      <AccountContext value={context}>
        <div className="min-h-dvh bg-mist">
          <header className="border-b border-line bg-paper"><div className="mx-auto flex h-16 max-w-[1080px] items-center justify-between px-5 sm:px-9"><Logo href="/" /><button type="button" onClick={signOut} className="btn btn-quiet">Sign out</button></div></header>
          <main id="main" className="mx-auto max-w-[1080px] px-5 py-9 sm:px-9 lg:py-14">{children}</main>
        </div>
      </AccountContext>
    );
  }
  return (
    <AccountContext value={context}>
      <div className="min-h-dvh bg-mist lg:pl-[248px]">
        <aside className="fixed inset-y-0 left-0 hidden w-[248px] border-r border-line bg-paper lg:block"><Sidebar id="desk" /></aside>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-paper px-5 lg:hidden">
          <Logo href="/app" />
          <button type="button" onClick={() => setMenu(true)} aria-expanded={menu} className="-mr-2 grid size-11 place-items-center"><span className="sr-only">Open menu</span><ListIcon size={26} /></button>
        </header>
        {menu && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label="Close menu" onClick={() => setMenu(false)} className="absolute inset-0 bg-ink/45" />
            <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} transition={{ duration: 0.28, ease: [0.22, 0.8, 0.24, 1] }} role="dialog" aria-label="Menu" className="absolute inset-y-0 left-0 w-[290px] max-w-[85vw] bg-paper">
              <Sidebar id="phone" onNavigate={() => setMenu(false)} />
              <button type="button" autoFocus aria-label="Close menu" onClick={() => setMenu(false)} className="absolute top-5 right-3 grid size-11 place-items-center"><XIcon size={22} /></button>
            </motion.div>
          </div>
        )}
        <main id="main" className="mx-auto max-w-[1080px] px-5 py-9 sm:px-9 lg:py-12">{children}</main>
      </div>
    </AccountContext>
  );
}
