// DISABLED: legacy database-backed /admin console, commented out. Work continues in /admin-ui only.
// The original code is preserved below as comments; the stub export at the bottom keeps the route compiling.

// import type { Metadata } from "next";
//
// import { PageContainer } from "@/components/layout/page-container";
// import { AccessDenied } from "@/components/shared/access-denied";
// import { PageHeader } from "@/components/shared/page-header";
// import { TABLE_QUERY_KEYS } from "@/constants/pagination";
// import { PERMISSIONS } from "@/constants/permissions";
// import { RECORD_STATUS_VALUES } from "@/constants/status";
// import { CustomerAccountsWorkspace } from "@/features/customer-accounts/components/customer-accounts-workspace";
// import { requirePageAccess } from "@/lib/page-guard";
// import { resolveAllowedValue, resolveSearchTerm } from "@/lib/pagination";
// import { listCustomerAccounts } from "@/services/customer-account-service";
// import type { RawSearchParams } from "@/types/pagination";
//
// export const metadata: Metadata = { title: "Storefront Accounts" };
//
// export default async function StorefrontAccountsPage({
//   searchParams,
// }: {
//   searchParams: Promise<RawSearchParams>;
// }) {
//   const access = await requirePageAccess(PERMISSIONS.STOREFRONT_ACCOUNTS.VIEW);
//
//   if (!access.allowed) {
//     return (
//       <PageContainer>
//         <AccessDenied />
//       </PageContainer>
//     );
//   }
//
//   const params = await searchParams;
//   const result = await listCustomerAccounts(params);
//   const search = resolveSearchTerm(params);
//   const status = resolveAllowedValue(params, TABLE_QUERY_KEYS.STATUS, RECORD_STATUS_VALUES);
//
//   return (
//     <PageContainer>
//       <PageHeader
//         title="Storefront Accounts"
//         description="Customers who registered in the online shop. Deactivate an account to block sign-in."
//       />
//       <CustomerAccountsWorkspace
//         items={result.items}
//         meta={result.meta}
//         isFiltered={Boolean(search || status)}
//         exportFilters={{
//           ...(search ? { search } : {}),
//           ...(status ? { status } : {}),
//         }}
//       />
//     </PageContainer>
//   );
// }

export default function DisabledAdminPage() {
  return null;
}
