import type { ReactNode } from "react";

export function PortalShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-center text-3xl font-bold sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-2 max-w-xl text-center text-slate-600">{subtitle}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}
