import type { ReactNode } from "react";

import { BrandLogo } from "@/components/store/brand-logo";

export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid place-items-center px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-7 shadow-sm">
        <BrandLogo />
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

export const authInput =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 aria-invalid:border-rose-500";

export function FieldError({ message }: { message?: string }) {
  return message ? <span role="alert" className="mt-0.5 block text-xs font-normal text-rose-600">{message}</span> : null;
}
