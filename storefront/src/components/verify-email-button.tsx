"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { verifyEmailAction } from "@/features/auth/actions";

export function VerifyEmailButton({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  if (result?.ok) {
    return (
      <p className="text-sm">
        Your email is verified.{" "}
        <Link href="/login" className="text-green-700">
          Sign in
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Confirm that this is your email address.</p>
      {result ? (
        <p role="alert" className="text-sm text-red-600">
          {result.message}
        </p>
      ) : null}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const res = await verifyEmailAction({ token });
            setResult(res.ok ? { ok: true, message: "" } : { ok: false, message: res.message });
          })
        }
        className="w-full rounded-md bg-green-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Verifying…" : "Verify email"}
      </button>
    </div>
  );
}
