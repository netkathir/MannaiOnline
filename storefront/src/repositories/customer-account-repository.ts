import "server-only";

import { getPrisma } from "@/lib/prisma";

/** The only module in the storefront that touches Prisma. */

export interface CreateAccountData {
  readonly email: string;
  readonly emailNormalized: string;
  readonly passwordHash: string;
  readonly name: string;
  readonly phone?: string | undefined;
}

export const customerAccountRepository = {
  findByEmail(emailNormalized: string) {
    return getPrisma().customerAccount.findFirst({ where: { emailNormalized, deletedAt: null } });
  },

  findByPublicId(publicId: string) {
    return getPrisma().customerAccount.findFirst({ where: { publicId, deletedAt: null } });
  },

  create(data: CreateAccountData) {
    return getPrisma().customerAccount.create({ data });
  },

  updateProfile(id: number, data: { name: string; phone: string | null }) {
    return getPrisma().customerAccount.update({ where: { id }, data });
  },

  recordFailedLogin(id: number, count: number, lockedUntil: Date | null) {
    return getPrisma().customerAccount.update({
      where: { id },
      data: { failedLoginCount: count, lockedUntil },
    });
  },

  recordSuccessfulLogin(id: number) {
    return getPrisma().customerAccount.update({
      where: { id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
  },

  /** Replaces the hash, revokes issued cookies and clears any lockout. */
  setPassword(id: number, passwordHash: string) {
    return getPrisma().customerAccount.update({
      where: { id },
      data: {
        passwordHash,
        tokenVersion: { increment: 1 },
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });
  },

  markEmailVerified(id: number) {
    return getPrisma().customerAccount.update({ where: { id }, data: { emailVerifiedAt: new Date() } });
  },

  // --- email verification ---------------------------------------------------

  async replaceVerificationToken(accountId: number, tokenHash: string, expiresAt: Date) {
    const prisma = getPrisma();
    await prisma.$transaction([
      prisma.customerEmailVerificationToken.deleteMany({
        where: { customerAccountId: accountId, usedAt: null },
      }),
      prisma.customerEmailVerificationToken.create({
        data: { customerAccountId: accountId, tokenHash, expiresAt },
      }),
    ]);
  },

  /** Single-use: the conditional update only matches an unused, unexpired token. */
  async consumeVerificationToken(tokenHash: string, now: Date): Promise<number | null> {
    const prisma = getPrisma();
    const row = await prisma.customerEmailVerificationToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt <= now) return null;

    const claimed = await prisma.customerEmailVerificationToken.updateMany({
      where: { id: row.id, usedAt: null },
      data: { usedAt: now },
    });
    if (claimed.count !== 1) return null;

    await prisma.customerAccount.update({
      where: { id: row.customerAccountId },
      data: { emailVerifiedAt: now },
    });
    return row.customerAccountId;
  },

  // --- password reset -------------------------------------------------------

  async replaceResetToken(
    accountId: number,
    tokenHash: string,
    expiresAt: Date,
    requestedIp: string | null,
  ) {
    const prisma = getPrisma();
    await prisma.$transaction([
      prisma.customerPasswordResetToken.deleteMany({
        where: { customerAccountId: accountId, usedAt: null },
      }),
      prisma.customerPasswordResetToken.create({
        data: { customerAccountId: accountId, tokenHash, expiresAt, requestedIp },
      }),
    ]);
  },

  /** Marks the token used and returns its account, or null when invalid/expired/used. */
  async consumeResetToken(tokenHash: string, now: Date) {
    const prisma = getPrisma();
    const row = await prisma.customerPasswordResetToken.findUnique({
      where: { tokenHash },
      include: { customerAccount: true },
    });
    if (!row || row.usedAt || row.expiresAt <= now || row.customerAccount.deletedAt) return null;

    const claimed = await prisma.customerPasswordResetToken.updateMany({
      where: { id: row.id, usedAt: null },
      data: { usedAt: now },
    });
    return claimed.count === 1 ? row.customerAccount : null;
  },
};
