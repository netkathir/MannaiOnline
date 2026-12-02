import "server-only";

import { createTransport } from "nodemailer";

import { env, isMailConfigured, isProduction } from "@/config/env";

/**
 * Outbound mail. With SMTP unset, development logs the message to the console
 * (links are capabilities, so production never logs them).
 */
async function send(to: string, subject: string, text: string): Promise<void> {
  if (!isMailConfigured) {
    if (!isProduction) console.warn(`[mail:dev] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  const port = env.SMTP_PORT ?? 587;
  const transport = createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth:
      env.SMTP_USER && env.SMTP_PASSWORD
        ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
        : undefined,
  });
  await transport.sendMail({ from: env.SMTP_FROM, to, subject, text });
}

export function sendVerificationEmail(to: string, name: string, url: string): Promise<void> {
  return send(
    to,
    "Verify your email address",
    `Hi ${name},\n\nConfirm your email address to activate your account:\n${url}\n\nThis link expires in ${env.EMAIL_VERIFICATION_TTL_HOURS} hours. If you did not register, ignore this email.`,
  );
}

export function sendPasswordResetEmail(to: string, url: string): Promise<void> {
  return send(
    to,
    "Reset your password",
    `We received a request to reset your password:\n${url}\n\nThis link expires in ${env.PASSWORD_RESET_TOKEN_TTL_MINUTES} minutes. If you did not request it, ignore this email.`,
  );
}
