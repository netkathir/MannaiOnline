"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { EyeIcon, EyeOffIcon, LockIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { DEMO_ADMIN, useAdminAuth } from "@/components/admin/admin-auth";
import { Field } from "@/components/admin/kit";
import { BrandLogo } from "@/components/store/brand-logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

const schema = z.object({
  email: z.string().trim().min(1, "Email is required").pipe(z.email("Enter a valid email address")),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean(),
});
type Values = z.infer<typeof schema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const { signIn, session, ready, homeHref } = useAdminAuth();
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "", remember: true } });

  useEffect(() => {
    if (ready && session && homeHref) router.replace(homeHref);
  }, [ready, session, homeHref, router]);

  function onSubmit(values: Values) {
    setError("");
    setBusy(true);
    // Simulated network latency; there is no real authentication in Phase 1.
    setTimeout(() => {
      const result = signIn(values.email, values.password, values.remember);
      setBusy(false);
      // On success the effect above sends the user to their first permitted menu.
      if (!result.ok) setError(result.error);
    }, 600);
  }

  return (
    <main className="bg-sidebar flex min-h-dvh items-center justify-center p-4">
      <div className="bg-card w-full max-w-md rounded-2xl p-7 shadow-xl">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <BrandLogo className="shrink-0" />
          <div>
            <h1 className="font-display text-xl font-semibold">Admin Console</h1>
            <p className="text-muted-foreground text-sm">Sign in to manage MannaiOnline Home Appliances &amp; Furniture</p>
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {error ? (
            <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm">
              {error}
            </p>
          ) : null}
          <Field label="Email" required error={errors.email?.message}>
            <Input type="email" autoComplete="username" placeholder="admin@mannaionline.in" aria-invalid={Boolean(errors.email)} {...register("email")} />
          </Field>
          <Field label="Password" required error={errors.password?.message}>
            <div className="relative">
              <Input
                type={show ? "text" : "password"}
                autoComplete="current-password"
                className="pr-10"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
                className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
              >
                {show ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
              </button>
            </div>
          </Field>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm">
              <Controller
                control={control}
                name="remember"
                render={({ field }) => (
                  <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} aria-label="Remember me" />
                )}
              />
              Remember me
            </label>
            <Link href="/admin-ui/forgot-password" className="text-primary text-sm font-medium hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" size="lg" disabled={busy}>
            {busy ? <Spinner label="Signing in" /> : <LockIcon />} Sign in
          </Button>
        </form>

        <p className="bg-muted text-muted-foreground mt-5 rounded-lg p-3 text-xs">
          <strong className="text-foreground">Phase 1 demo:</strong> use <code>{DEMO_ADMIN.email}</code> /{" "}
          <code>{DEMO_ADMIN.password}</code>. Sign-in is simulated in your browser only.
        </p>
      </div>
    </main>
  );
}
