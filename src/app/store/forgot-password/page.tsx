"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthCard, FieldError, authInput } from "@/components/store/auth-card";

const schema = z.object({ email: z.string().trim().min(1, "Email is required").pipe(z.email("Enter a valid email address")) });

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  return (
    <AuthCard title="Forgot password" subtitle="We will send a verification code to your email.">
      {sent ? (
        <div className="text-center">
          <MailCheck className="text-primary mx-auto size-12" />
          <p className="mt-3 text-sm text-slate-600">If an account exists for <b>{sent}</b>, a verification code has been sent. (Demo: no email is sent.)</p>
          <Link href="/store/login" className="bg-primary mt-5 block rounded-md py-2.5 text-sm font-bold text-white">Back to sign in</Link>
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit((v) => setSent(v.email))} className="space-y-4">
          <label className="block text-sm font-medium">Email<input type="email" className={authInput} aria-invalid={Boolean(errors.email)} {...register("email")} /><FieldError message={errors.email?.message} /></label>
          <button type="submit" className="bg-primary hover:bg-primary-hover w-full rounded-md py-2.5 text-sm font-bold text-white">Send verification code</button>
          <Link href="/store/login" className="block text-center text-sm font-semibold text-slate-600 hover:underline">Back to sign in</Link>
        </form>
      )}
    </AuthCard>
  );
}
