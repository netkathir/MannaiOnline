"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { runAction } from "@/lib/action";
import { requireAccount } from "@/lib/current-account";
import type { ActionResult } from "@/lib/errors";
import { setSessionCookie } from "@/lib/session";
import { addressSchema, changePasswordSchema, profileSchema } from "@/lib/validation";
import { accountService } from "@/services/account-service";

export async function updateProfileAction(raw: unknown): Promise<ActionResult> {
  const account = await requireAccount();
  const result = await runAction(profileSchema, raw, (input) =>
    accountService.updateProfile(account, input),
  );
  if (result.ok) revalidatePath("/account");
  return result;
}

export async function changePasswordAction(raw: unknown): Promise<ActionResult> {
  const account = await requireAccount();
  return runAction(changePasswordSchema, raw, async (input) => {
    const tokenVersion = await accountService.changePassword(
      account,
      input.currentPassword,
      input.newPassword,
    );
    // Other devices are signed out by the version bump; this one stays signed in.
    await setSessionCookie({ accountPublicId: account.publicId, tokenVersion });
  });
}

export async function addAddressAction(raw: unknown): Promise<ActionResult> {
  const account = await requireAccount();
  const result = await runAction(addressSchema, raw, (input) =>
    accountService.addAddress(account, input),
  );
  if (result.ok) revalidatePath("/account");
  return result;
}

const publicIdSchema = z.object({ id: z.string().min(1).max(64) });

export async function removeAddressAction(raw: unknown): Promise<ActionResult> {
  const account = await requireAccount();
  const result = await runAction(publicIdSchema, raw, (input) =>
    accountService.removeAddress(account, input.id),
  );
  if (result.ok) revalidatePath("/account");
  return result;
}

export async function makeDefaultAddressAction(raw: unknown): Promise<ActionResult> {
  const account = await requireAccount();
  const result = await runAction(publicIdSchema, raw, (input) =>
    accountService.makeDefaultAddress(account, input.id),
  );
  if (result.ok) revalidatePath("/account");
  return result;
}
