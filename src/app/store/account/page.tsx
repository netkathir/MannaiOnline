"use client";

import { useState } from "react";
import { toast } from "sonner";

import { CustomerServiceCard } from "@/components/store/customer-service-card";
import { useAuth } from "@/components/store/auth-context";
import {
  isValidMobileNumber,
  sanitizeMobileNumber,
} from "@/lib/frontend-services/validation";

export default function ProfilePage() {
  const { customer, updateProfile } = useAuth();
  const [name, setName] = useState(customer?.name ?? "");
  const [phone, setPhone] = useState(customer?.phone ?? "");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  if (!customer) return null;

  function save(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Name is required";
    if (!isValidMobileNumber(phone))
      next.phone = "Enter a valid 10-digit phone number (numbers only)";
    setErrors(next);
    if (Object.keys(next).length) return;
    const result = updateProfile({
      name: name.trim(),
      phone: sanitizeMobileNumber(phone),
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Profile updated.");
  }

  const cls =
    "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm";
  return (
    <div className="space-y-5">
      <div className="max-w-lg rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="mb-4 text-xl font-bold">My profile</h1>
        <form onSubmit={save} noValidate className="space-y-4">
          <label className="block text-sm font-medium">
            Full name
            <input
              className={cls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name ? (
              <span role="alert" className="text-xs text-rose-600">
                {errors.name}
              </span>
            ) : null}
          </label>
          <label className="block text-sm font-medium">
            Email
            <input
              className={`${cls} bg-slate-50`}
              value={customer.email}
              disabled
            />
            <span className="text-xs font-normal text-slate-500">
              {customer.emailVerified ? "Verified" : "Not verified"} · email
              cannot be changed in the demo
            </span>
          </label>
          <label className="block text-sm font-medium">
            Phone
            <input
              className={cls}
              value={phone}
              inputMode="numeric"
              maxLength={10}
              onChange={(e) => setPhone(sanitizeMobileNumber(e.target.value))}
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone ? (
              <span role="alert" className="text-xs text-rose-600">
                {errors.phone}
              </span>
            ) : null}
          </label>
          <button
            type="submit"
            className="bg-primary hover:bg-primary-hover rounded-md px-5 py-2 text-sm font-bold text-white"
          >
            Save changes
          </button>
        </form>
      </div>
      <CustomerServiceCard />
    </div>
  );
}
