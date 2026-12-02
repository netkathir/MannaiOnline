"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { AddressForm } from "@/components/store/address-form";
import { useAuth } from "@/components/store/auth-context";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { Address } from "@/types/commerce";

export default function AddressesPage() {
  const { customer, saveAddress, deleteAddress, setDefaultAddress } = useAuth();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  if (!customer) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Saved addresses</h1>
        {editing === null ? (
          <button
            onClick={() => setEditing("new")}
            className="bg-primary flex items-center gap-1 rounded-md px-4 py-2 text-sm font-bold text-white"
          >
            <Plus className="size-4" /> Add address
          </button>
        ) : null}
      </div>
      {editing !== null ? (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-bold">
            {editing === "new" ? "Add address" : "Edit address"}
          </h2>
          <AddressForm
            initial={editing === "new" ? undefined : editing}
            onCancel={() => setEditing(null)}
            onSubmit={(v) => {
              saveAddress(editing === "new" ? v : { ...v, id: editing.id });
              toast.success("Address saved.");
              setEditing(null);
            }}
          />
        </div>
      ) : null}
      {customer.addresses.length === 0 && editing === null ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          No saved addresses yet.
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {customer.addresses.map((a) => (
            <li
              key={a.id}
              className="rounded-lg border border-slate-200 bg-white p-4 text-sm"
            >
              <p className="font-bold">
                {a.label}{" "}
                {a.addressType ? (
                  <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                    {a.addressType}
                  </span>
                ) : null}{" "}
                {a.isDefault ? (
                  <span className="bg-primary-soft text-primary-dark ml-1 rounded px-1.5 py-0.5 text-[10px]">
                    Default
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-slate-600">
                {a.fullName}
                <br />
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ""}
                <br />
                {a.city}, {a.state} - {a.pincode}
                <br />
                {a.country || "India"}
                <br />
                {a.phone}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                <button className="text-primary" onClick={() => setEditing(a)}>
                  Edit
                </button>
                {!a.isDefault ? (
                  <button
                    className="text-primary"
                    onClick={() => {
                      setDefaultAddress(a.id);
                      toast.success("Default address updated.");
                    }}
                  >
                    Set as default
                  </button>
                ) : null}
                <ConfirmDialog
                  trigger={<button className="text-rose-600">Delete</button>}
                  title="Delete this address?"
                  description="This address will be removed from your account."
                  confirmLabel="Delete"
                  variant="destructive"
                  onConfirm={() => {
                    deleteAddress(a.id);
                    toast.success("Address deleted.");
                  }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
