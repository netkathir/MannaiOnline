"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

import { makeDefaultAddressAction, removeAddressAction } from "@/features/account/actions";

interface AddressView {
  readonly id: string;
  readonly label: string | null;
  readonly recipient: string;
  readonly phone: string;
  readonly lines: readonly string[];
  readonly isDefault: boolean;
}

export function AddressList({ addresses }: { addresses: readonly AddressView[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: (raw: unknown) => Promise<unknown>, id: string) {
    startTransition(async () => {
      await action({ id });
      router.refresh();
    });
  }

  if (addresses.length === 0) {
    return <p className="text-sm text-slate-600">No saved addresses yet.</p>;
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {addresses.map((a) => (
        <li key={a.id} className="rounded-md border border-slate-200 p-4 text-sm">
          <p className="font-medium">
            {a.label || a.recipient}
            {a.isDefault ? (
              <span className="ml-2 rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-800">Default</span>
            ) : null}
          </p>
          <p>{a.recipient}</p>
          {a.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <p className="text-slate-600">{a.phone}</p>
          <div className="mt-3 flex gap-3">
            {!a.isDefault ? (
              <button
                type="button"
                disabled={pending}
                onClick={() => run(makeDefaultAddressAction, a.id)}
                className="text-green-700 disabled:opacity-60"
              >
                Make default
              </button>
            ) : null}
            <button
              type="button"
              disabled={pending}
              onClick={() => run(removeAddressAction, a.id)}
              className="text-red-600 disabled:opacity-60"
            >
              Remove
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
