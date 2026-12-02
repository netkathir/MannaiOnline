import Link from "next/link";

import { AuthCard } from "@/components/auth-card";
import { VerifyEmailButton } from "@/components/verify-email-button";

/**
 * Verification is a button press, not a GET side effect: mail scanners that
 * prefetch links would otherwise consume the single-use token.
 */
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthCard title="Verify your email">
      {token ? (
        <VerifyEmailButton token={token} />
      ) : (
        <p className="text-sm">
          This link is incomplete.{" "}
          <Link href="/login" className="text-green-700">
            Back to sign in
          </Link>
        </p>
      )}
    </AuthCard>
  );
}
