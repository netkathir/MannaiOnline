import "server-only";

import { env } from "@/config/env";
import { AppError } from "@/lib/errors";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/mail";
import { hashPassword, verifyPassword } from "@/lib/password";
import { hashToken, issueToken } from "@/lib/token";
import type { RegisterInput } from "@/lib/validation";
import { customerAccountRepository as accounts } from "@/repositories/customer-account-repository";

const GENERIC_LOGIN_ERROR = "Invalid email or password.";

/** Verified against for unknown emails, so response time does not reveal whether one exists. */
let dummyHash: Promise<string> | undefined;
function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("dummy-password-for-timing-equalisation");
  return dummyHash;
}

function verificationUrl(token: string): string {
  return `${env.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
}

function resetUrl(token: string): string {
  return `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
}

async function issueAndSendVerification(account: { id: number; email: string; name: string }) {
  const { plaintext, tokenHash } = issueToken();
  const expiresAt = new Date(Date.now() + env.EMAIL_VERIFICATION_TTL_HOURS * 3_600_000);
  await accounts.replaceVerificationToken(account.id, tokenHash, expiresAt);
  await sendVerificationEmail(account.email, account.name, verificationUrl(plaintext));
}

export const authService = {
  /**
   * An already-registered email returns the same outcome as a new one, so the form
   * cannot be used to discover which addresses have accounts.
   */
  async register(input: RegisterInput): Promise<void> {
    const emailNormalized = input.email;
    const existing = await accounts.findByEmail(emailNormalized);
    if (existing) {
      if (!existing.emailVerifiedAt) await issueAndSendVerification(existing);
      return;
    }

    const account = await accounts.create({
      email: input.email,
      emailNormalized,
      passwordHash: await hashPassword(input.password),
      name: input.name,
      phone: input.phone,
    });
    await issueAndSendVerification(account);
  },

  async verifyEmail(token: string): Promise<void> {
    const accountId = await accounts.consumeVerificationToken(hashToken(token), new Date());
    if (accountId === null) {
      throw new AppError("This verification link is invalid or has expired.", "VALIDATION");
    }
  },

  async resendVerification(email: string): Promise<void> {
    const account = await accounts.findByEmail(email);
    if (account && !account.emailVerifiedAt && account.status === "ACTIVE") {
      await issueAndSendVerification(account);
    }
  },

  /** Returns the claims for a session cookie. */
  async login(email: string, password: string): Promise<{ accountPublicId: string; tokenVersion: number }> {
    const now = new Date();
    const account = await accounts.findByEmail(email);

    if (!account) {
      await verifyPassword(await getDummyHash(), password);
      throw new AppError(GENERIC_LOGIN_ERROR, "UNAUTHENTICATED");
    }

    if (account.lockedUntil && account.lockedUntil > now) {
      throw new AppError("Too many failed attempts. Try again later.", "RATE_LIMITED");
    }

    if (!(await verifyPassword(account.passwordHash, password))) {
      const count = account.failedLoginCount + 1;
      const lock =
        count >= env.LOGIN_MAX_ATTEMPTS
          ? new Date(now.getTime() + env.LOGIN_LOCKOUT_MINUTES * 60_000)
          : null;
      await accounts.recordFailedLogin(account.id, lock ? 0 : count, lock);
      throw new AppError(GENERIC_LOGIN_ERROR, "UNAUTHENTICATED");
    }

    // Status is only disclosed to someone who proved they know the password.
    if (account.status !== "ACTIVE") {
      throw new AppError("This account is disabled. Contact support.", "FORBIDDEN");
    }
    if (!account.emailVerifiedAt) {
      throw new AppError("Verify your email address before signing in.", "FORBIDDEN");
    }

    await accounts.recordSuccessfulLogin(account.id);
    return { accountPublicId: account.publicId, tokenVersion: account.tokenVersion };
  },

  /** Always resolves the same way, whether or not the address has an account. */
  async requestPasswordReset(email: string, requestedIp: string | null): Promise<void> {
    const account = await accounts.findByEmail(email);
    if (!account || account.status !== "ACTIVE") return;

    const { plaintext, tokenHash } = issueToken();
    const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TOKEN_TTL_MINUTES * 60_000);
    await accounts.replaceResetToken(account.id, tokenHash, expiresAt, requestedIp);
    await sendPasswordResetEmail(account.email, resetUrl(plaintext));
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const account = await accounts.consumeResetToken(hashToken(token), new Date());
    if (!account) {
      throw new AppError("This reset link is invalid or has expired.", "VALIDATION");
    }
    await accounts.setPassword(account.id, await hashPassword(newPassword));
    // Also proves control of the mailbox the link was sent to.
    if (!account.emailVerifiedAt) await accounts.markEmailVerified(account.id);
  },
};
