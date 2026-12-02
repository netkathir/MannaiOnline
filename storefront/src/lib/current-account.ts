import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { readSessionClaims } from "@/lib/session";
import { accountService, type CurrentAccount } from "@/services/account-service";

/** Per-request, so the layout, page and actions share one database read. */
export const getCurrentAccount = cache(async (): Promise<CurrentAccount | null> => {
  return accountService.resolve(await readSessionClaims());
});

export async function requireAccount(): Promise<CurrentAccount> {
  const account = await getCurrentAccount();
  if (!account) redirect("/login");
  return account;
}
