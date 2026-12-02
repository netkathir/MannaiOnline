import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { SimpleForm } from "@/components/simple-form";
import { forgotPasswordAction } from "@/features/auth/actions";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Forgot your password?" description="Enter your email and we will send a reset link.">
      <SimpleForm
        submitLabel="Send reset link"
        action={forgotPasswordAction}
        successMessage="If an account exists for that email, a reset link is on its way."
        resetOnSuccess
        fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email", required: true }]}
      />
      <p className="mt-4 text-sm">
        <Link href="/login" className="text-green-700">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
