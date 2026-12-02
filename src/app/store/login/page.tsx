"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useAuth } from "@/components/store/auth-context";
import { AuthCard, FieldError, authInput } from "@/components/store/auth-card";
import { DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PASSWORD } from "@/data/mock-customers";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required").pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
});

function LoginForm() {
  const { signIn, sendVerificationCode } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [unverified, setUnverified] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  return (
    <AuthCard title="Sign in" subtitle="Welcome back.">
      <form noValidate onSubmit={handleSubmit((v) => {
        const r = signIn(v.email, v.password);
        if (r.ok) router.push(next && next.startsWith("/store") ? next : "/store");
        else {
          setError(r.error);
          setUnverified(r.needsVerification ? v.email.trim() : "");
        }
      })} className="space-y-4">
        {error ? <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}
        {unverified ? (
          <button
            type="button"
            onClick={() => {
              sendVerificationCode(unverified);
              router.push(`/store/verify-email?email=${encodeURIComponent(unverified)}${next ? `&next=${encodeURIComponent(next)}` : ""}`);
            }}
            className="text-primary-dark text-sm font-semibold underline"
          >
            Send me a verification code
          </button>
        ) : null}
        <label className="block text-sm font-medium">Email<input type="email" autoComplete="username" className={authInput} aria-invalid={Boolean(errors.email)} {...register("email")} /><FieldError message={errors.email?.message} /></label>
        <label className="block text-sm font-medium">Password
          <span className="relative block">
            <input type={show ? "text" : "password"} autoComplete="current-password" className={`${authInput} pr-10`} aria-invalid={Boolean(errors.password)} {...register("password")} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
          </span>
          <FieldError message={errors.password?.message} />
        </label>
        <div className="text-right"><Link href="/store/forgot-password" className="text-primary-dark text-sm font-semibold hover:underline">Forgot password?</Link></div>
        <button type="submit" className="bg-primary hover:bg-primary-hover w-full rounded-md py-2.5 text-sm font-bold text-white">Sign in</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">New here? <Link href="/store/register" className="text-primary-dark font-semibold hover:underline">Create an account</Link></p>
      <p className="mt-4 rounded-md bg-slate-50 p-3 text-xs text-slate-600"><b>Demo:</b> {DEMO_CUSTOMER_EMAIL} / {DEMO_CUSTOMER_PASSWORD}. Sign-in is simulated in your browser.</p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
