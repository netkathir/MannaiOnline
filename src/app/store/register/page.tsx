"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { useAuth } from "@/components/store/auth-context";
import { AuthCard, FieldError, authInput } from "@/components/store/auth-card";
import {
  isValidMobileNumber,
  sanitizeMobileNumber,
} from "@/lib/frontend-services/validation";
import { PINCODE_PATTERN } from "@/lib/frontend-services/pincodes";

const schema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required"),
    lastName: z.string().trim().min(1, "Last name is required"),
    email: z
      .string()
      .trim()
      .min(1, "Email address is required")
      .pipe(z.email("Enter a valid email address")),
    phone: z
      .string()
      .trim()
      .refine(isValidMobileNumber, "Enter a valid 10-digit phone number"),
    pincode: z.string().trim().regex(PINCODE_PATTERN, "Enter a valid 6-digit PIN code"),
    password: z
      .string()
      .min(8, "At least 8 characters")
      .regex(/[A-Za-z]/, "Include a letter")
      .regex(/[0-9]/, "Include a number"),
    confirm: z.string().min(1, "Confirm your password"),
    terms: z.boolean().refine((v) => v, "You must accept the terms"),
  })
  .refine((d) => d.password === d.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });
type Values = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerCustomer } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { terms: false },
  });
  const pw = useWatch({ control, name: "password" }) ?? "";
  const checks = [
    ["8+ characters", pw.length >= 8],
    ["A letter", /[A-Za-z]/.test(pw)],
    ["A number", /[0-9]/.test(pw)],
  ] as const;

  return (
    <AuthCard
      title="Create an account"
      subtitle="Shop home appliances and furniture from MannaiOnline."
    >
      <form
        noValidate
        onSubmit={handleSubmit((v) => {
          const r = registerCustomer({
            firstName: v.firstName,
            password: v.password,
            pincode: v.pincode,
            lastName: v.lastName,
            email: v.email,
            phone: v.phone,
          });
          if (r.ok)
            router.push(
              `/store/verify-email?email=${encodeURIComponent(v.email.trim())}`,
            );
          else setError(r.error);
        })}
        className="space-y-3"
      >
        {error ? (
          <p
            role="alert"
            className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {error}
          </p>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            First name
            <input
              className={authInput}
              autoComplete="given-name"
              aria-invalid={Boolean(errors.firstName)}
              {...register("firstName")}
            />
            <FieldError message={errors.firstName?.message} />
          </label>
          <label className="block text-sm font-medium">
            Last name
            <input
              className={authInput}
              autoComplete="family-name"
              aria-invalid={Boolean(errors.lastName)}
              {...register("lastName")}
            />
            <FieldError message={errors.lastName?.message} />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Email address
          <input
            type="email"
            autoComplete="email"
            className={authInput}
            aria-invalid={Boolean(errors.email)}
            {...register("email")}
          />
          <FieldError message={errors.email?.message} />
        </label>
        <label className="block text-sm font-medium">
          Phone
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            autoComplete="tel-national"
            className={authInput}
            aria-invalid={Boolean(errors.phone)}
            {...register("phone", {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                event.target.value = sanitizeMobileNumber(event.target.value);
              },
            })}
          />
          <FieldError message={errors.phone?.message} />
        </label>
        <label className="block text-sm font-medium">
          PIN code
          <input
            inputMode="numeric"
            maxLength={6}
            autoComplete="postal-code"
            className={authInput}
            aria-invalid={Boolean(errors.pincode)}
            {...register("pincode", {
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                event.target.value = event.target.value.replace(/\D/g, "");
              },
            })}
          />
          <FieldError message={errors.pincode?.message} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            autoComplete="new-password"
            className={authInput}
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          <FieldError message={errors.password?.message} />
        </label>
        <ul className="flex flex-wrap gap-3 text-xs">
          {checks.map(([t, ok]) => (
            <li key={t} className={ok ? "text-emerald-600" : "text-slate-400"}>
              {ok ? "✓" : "○"} {t}
            </li>
          ))}
        </ul>
        <label className="block text-sm font-medium">
          Confirm password
          <input
            type="password"
            autoComplete="new-password"
            className={authInput}
            aria-invalid={Boolean(errors.confirm)}
            {...register("confirm")}
          />
          <FieldError message={errors.confirm?.message} />
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" {...register("terms")} />
          <span>
            I agree to the{" "}
            <Link href="/store/terms" className="underline" target="_blank">
              Terms &amp; Conditions
            </Link>{" "}
            and{" "}
            <Link href="/store/privacy" className="underline" target="_blank">
              Privacy Notice
            </Link>
            .
          </span>
        </label>
        <FieldError message={errors.terms?.message} />
        <button
          type="submit"
          className="bg-primary hover:bg-primary-hover w-full rounded-md py-2.5 text-sm font-bold text-white"
        >
          Create account
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link
          href="/store/login"
          className="text-primary-dark font-semibold hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
