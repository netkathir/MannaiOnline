import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth-card";
import { SimpleForm } from "@/components/simple-form";
import { registerAction } from "@/features/auth/actions";
import { getCurrentAccount } from "@/lib/current-account";

export default async function RegisterPage() {
  if (await getCurrentAccount()) redirect("/account");

  return (
    <AuthCard title="Create your account" description="We will email you a link to verify your address.">
      <SimpleForm
        submitLabel="Register"
        action={registerAction}
        successMessage="Check your email for a verification link."
        resetOnSuccess
        fields={[
          { name: "name", label: "Full name", autoComplete: "name", required: true },
          { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
          { name: "phone", label: "Phone (optional)", type: "tel", autoComplete: "tel" },
          { name: "password", label: "Password", type: "password", autoComplete: "new-password", required: true },
          { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password", required: true },
        ]}
      />
      <p className="mt-4 text-sm text-slate-600">
        Already registered?{" "}
        <Link href="/login" className="text-green-700">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
