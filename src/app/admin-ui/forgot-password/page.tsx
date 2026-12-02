"use client";

import Link from "next/link";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Field } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/store/brand-logo";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required").pipe(z.email("Enter a valid email address")),
});

export default function AdminForgotPasswordPage() {
  const [sent, setSent] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  return (
    <main className="bg-sidebar flex min-h-dvh items-center justify-center p-4">
      <div className="bg-card w-full max-w-md rounded-2xl p-7 shadow-xl">
        <BrandLogo className="mb-4 justify-center" />
        {sent ? (
          <div className="space-y-4 text-center">
            <MailCheckIcon className="text-primary mx-auto size-10" />
            <h1 className="font-display text-xl font-semibold">Check your inbox</h1>
            <p className="text-muted-foreground text-sm">
              If an account exists for <strong>{sent}</strong>, a verification code would be sent. (Demo only: no email is sent in Phase 1.)
            </p>
            <Button asChild className="w-full">
              <Link href="/admin-ui/login">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit((v) => setSent(v.email))} className="space-y-4">
            <div>
              <h1 className="font-display text-xl font-semibold">Forgot password</h1>
              <p className="text-muted-foreground text-sm">Enter your email and we will send a verification code.</p>
            </div>
            <Field label="Email" required error={errors.email?.message}>
              <Input type="email" aria-invalid={Boolean(errors.email)} {...register("email")} />
            </Field>
            <Button type="submit" className="w-full">
              Send verification code
            </Button>
            <Link href="/admin-ui/login" className="text-primary block text-center text-sm font-medium hover:underline">
              Back to sign in
            </Link>
          </form>
        )}
      </div>
    </main>
  );
}
