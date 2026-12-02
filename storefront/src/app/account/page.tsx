import { AddressList } from "@/components/address-list";
import { SimpleForm } from "@/components/simple-form";
import {
  addAddressAction,
  changePasswordAction,
  updateProfileAction,
} from "@/features/account/actions";
import { requireAccount } from "@/lib/current-account";
import { accountService } from "@/services/account-service";

export default async function AccountPage() {
  const account = await requireAccount();
  const addresses = await accountService.listAddresses(account);

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold">Profile</h2>
        <p className="mb-4 text-sm text-slate-600">{account.email}</p>
        <SimpleForm
          submitLabel="Save profile"
          action={updateProfileAction}
          successMessage="Profile updated."
          fields={[
            { name: "name", label: "Full name", required: true, defaultValue: account.name },
            { name: "phone", label: "Phone", type: "tel", defaultValue: account.phone ?? "" },
          ]}
        />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold">Change password</h2>
        <SimpleForm
          submitLabel="Change password"
          action={changePasswordAction}
          successMessage="Password changed. Other devices have been signed out."
          resetOnSuccess
          fields={[
            { name: "currentPassword", label: "Current password", type: "password", autoComplete: "current-password", required: true },
            { name: "newPassword", label: "New password", type: "password", autoComplete: "new-password", required: true },
            { name: "confirmPassword", label: "Confirm new password", type: "password", autoComplete: "new-password", required: true },
          ]}
        />
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 md:col-span-2">
        <h2 className="mb-4 text-lg font-semibold">Delivery addresses</h2>
        <AddressList
          addresses={addresses.map((a) => ({
            id: a.publicId,
            label: a.label,
            recipient: a.recipient,
            phone: a.phone,
            lines: [a.addressLine1, a.addressLine2, `${a.city}, ${a.state} ${a.postalCode}`, a.country].filter(
              (line): line is string => Boolean(line),
            ),
            isDefault: a.isDefault,
          }))}
        />
        <h3 className="mb-3 mt-6 font-medium">Add an address</h3>
        <div className="max-w-md">
          <SimpleForm
            submitLabel="Save address"
            action={addAddressAction}
            successMessage="Address saved."
            resetOnSuccess
            fields={[
              { name: "label", label: "Label (Home, Office…)" },
              { name: "recipient", label: "Recipient name", required: true },
              { name: "phone", label: "Phone", type: "tel", required: true },
              { name: "addressLine1", label: "Address line 1", required: true },
              { name: "addressLine2", label: "Address line 2" },
              { name: "city", label: "City", required: true },
              { name: "state", label: "State", required: true },
              { name: "postalCode", label: "Postal code", required: true },
              { name: "isDefault", label: "Make this my default address", type: "checkbox" },
            ]}
          />
        </div>
      </section>
    </div>
  );
}
