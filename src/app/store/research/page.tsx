"use client";

import { AirVent, BookOpen, Lightbulb, Refrigerator, Sofa } from "lucide-react";
import { toast } from "sonner";

import { PortalForm } from "@/components/store/portal-form";
import { useAuth } from "@/components/store/auth-context";
import { useCollection } from "@/hooks/use-collection";
import { COLLECTIONS, nowIso, readCollection } from "@/lib/frontend-services/collections";

const GUIDES = [
  { icon: Refrigerator, title: "Choosing the Right Refrigerator", text: "Plan about 100 L per family member. Double door frost-free models suit families of 3-4; go side-by-side for 5 or more and frequent bulk shopping." },
  { icon: AirVent, title: "AC Tonnage Made Simple", text: "1 ton cools up to about 120 sq ft, 1.5 ton up to 180 sq ft and 2 ton up to 250 sq ft. Pick a 5-star inverter model for rooms you use every day." },
  { icon: Sofa, title: "Sizing Your Sofa & Dining Set", text: "Leave 75-90 cm walkways around furniture. A 3-seater needs roughly a 7 ft wall; a 6-seater dining table needs a 10 x 10 ft space." },
];

export default function ResearchPage() {
  const { customer } = useAuth();
  const research = useCollection(COLLECTIONS.research);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-center text-3xl font-bold sm:text-4xl">Home Planning &amp; Consultation</h1>
      <p className="mx-auto mt-2 max-w-xl text-center text-slate-600">Expert buying guides and free one-to-one advice to help you choose the right appliances and furniture for your home.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {GUIDES.map(({ icon: Icon, title, text }) => (
          <article key={title} className="rounded-lg border border-slate-200 bg-white p-5">
            <Icon className="text-primary size-6" />
            <h2 className="mt-3 font-bold">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{text}</p>
          </article>
        ))}
      </div>
      <section className="mt-6 rounded-lg border border-slate-200 bg-sky-50 p-6">
        <h2 className="flex items-center gap-2 text-xl font-bold"><BookOpen className="size-5" /> Smart buying tips</h2>
        <div className="mt-3 grid gap-4 text-sm text-slate-700 md:grid-cols-2">
          <p><b>Save on power bills.</b> BLDC fans, inverter ACs and 5-star refrigerators cost a little more upfront but can cut running costs by up to 50%.</p>
          <p><b>Measure before you buy.</b> Check door widths, lift size and staircase turns for large furniture, and leave ventilation space around fridges and washers.</p>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-2xl" aria-labelledby="submit-research">
        <h2 id="submit-research" className="mb-4 text-center text-2xl font-bold">Book a free home consultation</h2>
        <PortalForm
          key={customer?.id ?? "guest"}
          formId="research-form"
          icon={<Lightbulb className="text-primary size-8" />}
          submitLabel="Submit"
          attachments
          initial={{ name: customer?.name ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "" }}
          fields={[
            { name: "name", label: "Your name", type: "text", required: true },
            { name: "email", label: "Email", type: "email", required: true },
            { name: "phone", label: "Phone", type: "tel", required: true },
            { name: "title", label: "What are you planning?", type: "text", required: true, placeholder: "e.g. Kitchen renovation, living room makeover" },
            { name: "description", label: "Tell us about your space", type: "textarea", required: true, placeholder: "Room sizes, family size, current appliances, style preferences, budget…" },
            { name: "supportRequired", label: "How can we help?", type: "textarea", placeholder: "Product recommendations, layout advice, showroom visit, home visit…" },
          ]}
          onSubmit={(v, files, stored) => {
            const record = {
              name: String(v.name),
              email: String(v.email),
              phone: String(v.phone),
              title: String(v.title),
              description: String(v.description),
              supportRequired: String(v.supportRequired),
              attachments: files,
              status: "New" as const,
              adminNotes: "",
              createdAt: nowIso(),
            };
            let created = research.create("RSH-", { ...record, files: stored });
            // Browser storage is small: if the files did not fit, keep the idea without their contents.
            if (stored.length > 0 && !readCollection(COLLECTIONS.research).some((r) => r.id === created.id)) {
              created = research.create("RSH-", { ...record, files: [] });
              toast.warning("The files were too large to keep in this demo, so your submission was saved without them.");
            }
            return created.id;
          }}
          successTitle="Submission received"
          successText="Thank you! Our home expert will call you to understand your needs and schedule a showroom or home visit."
        />
      </section>
    </div>
  );
}
