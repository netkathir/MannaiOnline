import { BadgeCheck, Truck, Wrench, Wallet } from "lucide-react";

const ITEMS = [
  { icon: Truck, title: "Free home delivery", text: "Careful doorstep delivery on big orders" },
  { icon: Wrench, title: "Installation & demo", text: "Expert setup for appliances & furniture" },
  { icon: BadgeCheck, title: "Genuine brand warranty", text: "100% original products, billed with GST" },
  { icon: Wallet, title: "Secure payments", text: "UPI, cards and net banking" },
];

export function TrustStrip() {
  return (
    <section className="border-b border-slate-200 bg-white">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-4 lg:grid-cols-4">
        {ITEMS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-center gap-3">
            <Icon className="text-primary size-6 shrink-0" />
            <span>
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-slate-500">{text}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
