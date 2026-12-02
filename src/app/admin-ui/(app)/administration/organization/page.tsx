import { redirect } from "next/navigation";

// Organization management is disabled.
export default function OrganizationPage() {
  redirect("/admin-ui/dashboard");
}
