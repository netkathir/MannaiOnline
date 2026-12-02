"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { MailCheck } from "lucide-react";

import { useAuth } from "@/components/store/auth-context";
import { AuthCard, FieldError, authInput } from "@/components/store/auth-card";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS } from "@/lib/frontend-services/collections";

/**
 * Email verification step of registration (FSD portal module 1). No email can be
 * sent from the browser, so the issued code is shown on this screen (demo only).
 */
function VerifyEmailForm() {
  const params = useSearchParams();
  const router = useRouter();
  const email = (params.get("email") ?? "").trim();
  const next = params.get("next");
  const { verifyEmail, sendVerificationCode, pendingCode } = useAuth();
  const { items: customers } = useCollection(COLLECTIONS.customers);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);

  const customer = customers.find((c) => c.email.toLowerCase() === email.toLowerCase());
  const issued = email ? pendingCode(email) : null;

  if (!email || !customer) {
    return (
      <AuthCard title="Verify your email">
        <p className="text-sm text-slate-600">We could not find an account to verify. Please register or sign in.</p>
        <div className="mt-4 flex gap-3 text-sm font-semibold">
          <Link href="/store/register" className="text-primary-dark hover:underline">Create an account</Link>
          <Link href="/store/login" className="text-primary-dark hover:underline">Sign in</Link>
        </div>
      </AuthCard>
    );
  }

  if (customer.emailVerified) {
    return (
      <AuthCard title="Email already verified">
        <p className="text-sm text-slate-600">{customer.email} is already verified. You can sign in.</p>
        <Link href="/store/login" className="bg-primary mt-4 block rounded-md py-2.5 text-center text-sm font-bold text-white">Sign in</Link>
      </AuthCard>
    );
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!/^\d{6}$/.test(code.trim())) return setError("Enter the 6-digit code.");
    const result = verifyEmail(email, code);
    if (result.ok) router.replace(next && next.startsWith("/store") ? next : "/store");
    else setError(result.error);
  }

  return (
    <AuthCard title="Verify your email" subtitle={`We sent a 6-digit verification code to ${email}.`}>
      <form noValidate onSubmit={submit} className="space-y-4">
        <div className="text-center"><MailCheck className="text-primary mx-auto size-10" /></div>
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Demo only: no email is sent from this browser.{" "}
          {issued ? <>Your code is <b className="font-mono text-sm tracking-widest">{issued}</b>.</> : "Your code has expired. Request a new one."}
        </p>
        {error ? <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
        <label className="block text-sm font-medium">
          Verification code
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            className={`${authInput} text-center font-mono text-lg tracking-[0.4em]`}
            aria-invalid={Boolean(error)}
          />
          <FieldError message={undefined} />
        </label>
        <button type="submit" className="bg-primary hover:bg-primary-hover w-full rounded-md py-2.5 text-sm font-bold text-white">Verify and continue</button>
      </form>
      <div className="mt-4 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => { sendVerificationCode(email); setCode(""); setError(""); setResent(true); }}
          className="text-primary-dark font-semibold hover:underline"
        >
          Resend code
        </button>
        <Link href="/store/login" className="text-slate-600 hover:underline">Back to sign in</Link>
      </div>
      {resent ? <p role="status" className="mt-2 text-xs text-slate-500">A new code has been issued. It is valid for 10 minutes.</p> : null}
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailForm />
    </Suspense>
  );
}
