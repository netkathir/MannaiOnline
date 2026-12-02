import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthCard } from "@/components/auth-card";
import { SimpleForm } from "@/components/simple-form";
import { loginAction } from "@/features/auth/actions";
import { getCurrentAccount } from "@/lib/current-account";

export default async function LoginPage() {
  if (await getCurrentAccount()) redirect("/account");

  return (
    <AuthCard title="Sign in">
      <SimpleForm
        submitLabel="Sign in"
        action={loginAction}
        redirectTo="/account"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email", required: true },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password", required: true },
        ]}
      />
      <div className="mt-4 flex justify-between text-sm">
        <Link href="/forgot-password" className="text-green-700">
          Forgot password?
        </Link>
        <Link href="/register" className="text-green-700">
          Create an account
        </Link>
      </div>
    </AuthCard>
  );
}
