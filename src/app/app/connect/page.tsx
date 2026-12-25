"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountKey } from "@/components/app/account-keys";
import { Loaded, PageTitle } from "@/components/app/parts";
import { useAccount } from "@/components/app/shell";
import { bothConnected, loadVault } from "@/lib/training";
import type { Vault } from "@/lib/types";
import { useResource } from "@/lib/use-resource";

/** The step between signing up and the dashboard. */
export default function ConnectScreen() {
  const first = useResource(loadVault, []);
  return (
    <>
      <PageTitle title="Connect your two free accounts" sub="Kaveri works inside your own accounts, so your models belong to you and training costs nothing. Each key is checked at once, stored encrypted and never shown again." />
      <Loaded resource={first}>{(vault) => <Keys initial={vault} />}</Loaded>
    </>
  );
}

function Keys({ initial }: { initial: Vault }) {
  const router = useRouter();
  const { setVault: share } = useAccount();
  const [vault, setVault] = useState(initial);
  useEffect(() => {
    share(vault);
    if (bothConnected(vault) && vault.huggingface.can_chat !== false) router.replace("/app");
  }, [vault, share, router]);
  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <AccountKey id="huggingface" entry={vault.huggingface} onChange={setVault} />
        <AccountKey id="kaggle" entry={vault.kaggle} onChange={setVault} />
      </div>
      {bothConnected(vault) && <p className="mt-8"><Link href="/app" className="btn btn-main">Go to the dashboard</Link></p>}
    </>
  );
}
