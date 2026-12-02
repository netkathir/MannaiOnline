import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { SimpleForm } from "@/components/simple-form";
import { resetPasswordAction } from "@/features/auth/actions";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <AuthCard title="Reset link missing">
        <p className="text-sm">
          This link is incomplete.{" "}
          <Link href="/forgot-password" className="text-green-700">
            Request a new one
          </Link>
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password">
      <SimpleForm
        submitLabel="Reset password"
        action={resetPasswordAction}
        extra={{ token }}
        redirectTo="/login"
        fields={[
          { name: "password", label: "New password", type: "password", autoComplete: "new-password", required: true },
          { name: "confirmPassword", label: "Confirm password", type: "password", autoComplete: "new-password", required: true },
        ]}
      />
    </AuthCard>
  );
}
