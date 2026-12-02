"use client";

import { useState } from "react";
import { Calendar, ChefHat, Users } from "lucide-react";

import { PortalForm } from "@/components/store/portal-form";
import { PortalShell } from "@/components/store/portal-shell";
import { useAuth } from "@/components/store/auth-context";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCollection, useSettings } from "@/hooks/use-collection";
import { formatDate, inr } from "@/lib/frontend-services/calc";
import { COLLECTIONS, nowIso } from "@/lib/frontend-services/collections";
import type { TrainingProgram } from "@/types/commerce";

export default function TrainingPage() {
  const { customer } = useAuth();
  const { items: programs } = useCollection(COLLECTIONS.trainingPrograms);
  const regs = useCollection(COLLECTIONS.trainingRegistrations);
  const [selected, setSelected] = useState<TrainingProgram | null>(null);
  const [settings] = useSettings();
  const visible = programs;
  const taken = (id: string) => regs.items.filter((r) => r.programId === id).length;

  return (
    <PortalShell title="Demos & Workshops" subtitle="Live cooking demos, appliance care clinics and showroom expos - see products in action before you buy.">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={settings.trainingImage || "/images/catalog/kitchen-built-in.webp"}
        alt="Demos & Workshops at MannaiOnline"
        className="mb-6 max-h-64 w-full rounded-lg object-cover"
      />
      {visible.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">No demos or workshops are scheduled right now. Please check back soon.</p>
      ) : (
        <ul className="space-y-4">
          {visible.map((p) => {
            const left = p.seats === null ? null : Math.max(0, p.seats - taken(p.id));
            const open = p.status === "Available Now" && (left === null || left > 0);
            const topics = p.topics.split(",").map((t) => t.trim()).filter(Boolean);
            return (
              <li key={p.id} className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt={p.title} className="mb-3 h-32 w-56 max-w-full rounded-md object-cover" />
                    ) : null}
                    <p className="text-primary-dark text-xs font-bold uppercase">{p.level}{p.instructor ? ` · ${p.instructor}` : ""}</p>
                    <h2 className="text-lg font-bold">{p.title}</h2>
                    <p className="mt-1 text-sm text-slate-600">{p.description}</p>
                    {topics.length > 0 ? <p className="mt-2 text-xs text-slate-600">Topics: {topics.join(", ")}</p> : null}
                    <p className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">
                      {p.startDate ? (
                        <span className="flex items-center gap-1"><Calendar className="size-3.5" /> {formatDate(p.startDate)}{p.endDate ? ` – ${formatDate(p.endDate)}` : ""}{p.duration ? ` · ${p.duration}` : ""}</span>
                      ) : p.duration ? (
                        <span className="flex items-center gap-1"><Calendar className="size-3.5" /> {p.duration}</span>
                      ) : null}
                      <span className="flex items-center gap-1"><Users className="size-3.5" /> {open ? (left === null ? "Seats available" : `${left} seats left`) : p.status === "Available Now" ? "Full" : p.status}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold">{p.price ? inr(p.price) : "Free"}</p>
                    <button disabled={!open} onClick={() => setSelected(p)} className="bg-primary hover:bg-primary-hover mt-2 rounded-md px-5 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300">{open ? "Register" : "Unavailable"}</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={selected !== null} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><ChefHat className="size-5" /> Register</DialogTitle>
            <DialogDescription>{selected?.title}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            {selected ? (
              <PortalForm
                formId="training-form"
                submitLabel="Complete registration"
                initial={{ name: customer?.name ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "" }}
                fields={[
                  { name: "name", label: "Your name", type: "text", required: true },
                  { name: "email", label: "Email", type: "email", required: true },
                  { name: "phone", label: "Phone", type: "tel", required: true },
                  { name: "message", label: "Message (optional)", type: "textarea" },
                ]}
                onSubmit={(v) =>
                  regs.create("TRG-", { programId: selected.id, name: String(v.name), email: String(v.email), phone: String(v.phone), message: String(v.message), status: "New", adminNotes: "", createdAt: nowIso() }).id
                }
                successTitle="Registration received"
                successText="We have recorded your registration and will confirm your slot by phone. Any payment is handled at the showroom."
              />
            ) : null}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </PortalShell>
  );
}
