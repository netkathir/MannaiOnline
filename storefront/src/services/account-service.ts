import "server-only";

import { AppError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { SessionClaims } from "@/lib/session-token";
import type { AddressInput } from "@/lib/validation";
import { customerAccountRepository as accounts } from "@/repositories/customer-account-repository";
import { customerAddressRepository as addresses } from "@/repositories/customer-address-repository";

export interface CurrentAccount {
  readonly id: number;
  readonly publicId: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly tokenVersion: number;
}

export const accountService = {
  /**
   * Resolves live account state on every request. A deactivated or deleted account,
   * or a cookie issued before a password change, resolves to null.
   */
  async resolve(claims: SessionClaims | null): Promise<CurrentAccount | null> {
    if (!claims) return null;
    const account = await accounts.findByPublicId(claims.accountPublicId);
    if (
      !account ||
      account.status !== "ACTIVE" ||
      !account.emailVerifiedAt ||
      account.tokenVersion !== claims.tokenVersion
    ) {
      return null;
    }
    return {
      id: account.id,
      publicId: account.publicId,
      name: account.name,
      email: account.email,
      phone: account.phone,
      tokenVersion: account.tokenVersion,
    };
  },

  async updateProfile(account: CurrentAccount, input: { name: string; phone?: string | undefined }) {
    await accounts.updateProfile(account.id, { name: input.name, phone: input.phone ?? null });
  },

  /** Returns the new token version so the caller can re-issue the current cookie. */
  async changePassword(
    account: CurrentAccount,
    currentPassword: string,
    newPassword: string,
  ): Promise<number> {
    const stored = await accounts.findByPublicId(account.publicId);
    if (!stored || !(await verifyPassword(stored.passwordHash, currentPassword))) {
      throw new AppError("Your current password is incorrect.", "VALIDATION", [
        { field: "currentPassword", message: "Your current password is incorrect." },
      ]);
    }
    if (await verifyPassword(stored.passwordHash, newPassword)) {
      throw new AppError("Choose a password you have not used before.", "VALIDATION", [
        { field: "newPassword", message: "Choose a password you have not used before." },
      ]);
    }
    const updated = await accounts.setPassword(account.id, await hashPassword(newPassword));
    return updated.tokenVersion;
  },

  listAddresses(account: CurrentAccount) {
    return addresses.list(account.id);
  },

  async addAddress(account: CurrentAccount, input: AddressInput) {
    if ((await addresses.count(account.id)) >= addresses.maxAddresses) {
      throw new AppError(`You can save up to ${addresses.maxAddresses} addresses.`, "CONFLICT");
    }
    await addresses.create(account.id, input);
  },

  async removeAddress(account: CurrentAccount, publicId: string) {
    if (!(await addresses.delete(account.id, publicId))) {
      throw new AppError("Address not found.", "NOT_FOUND");
    }
  },

  async makeDefaultAddress(account: CurrentAccount, publicId: string) {
    if (!(await addresses.setDefault(account.id, publicId))) {
      throw new AppError("Address not found.", "NOT_FOUND");
    }
  },
};
