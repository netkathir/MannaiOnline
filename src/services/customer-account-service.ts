import "server-only";

import { EXPORT_MAX_ROWS, TABLE_QUERY_KEYS } from "@/constants/pagination";
import { ERROR_MESSAGES } from "@/constants/messages";
import {
  AUDIT_ACTIONS,
  RECORD_STATUS,
  RECORD_STATUS_LABELS,
  RECORD_STATUS_VALUES,
  type RecordStatus,
} from "@/constants/status";
import { NotFoundError } from "@/lib/errors";
import { resolveAllowedValue, resolvePagination, resolveSearchTerm, resolveSort } from "@/lib/pagination";
import * as auditRepository from "@/repositories/audit-repository";
import * as accountRepository from "@/repositories/customer-account-repository";
import {
  CUSTOMER_ACCOUNT_SORT_FIELDS,
  type CustomerAccountRow,
} from "@/repositories/customer-account-repository";
import type {
  CustomerAccountExportResult,
  CustomerAccountListItem,
} from "@/types/customer-account";
import type { PaginatedResult, RawSearchParams } from "@/types/pagination";
import type { ActorContext } from "@/types/session";
import { toCsv } from "@/utils/csv";
import { formatDate, formatFullName } from "@/utils/format";
import type { ExportCustomerAccountsInput } from "@/validations/customer-account";

const ENTITY_TYPE = "CustomerAccount";

interface AuditMeta {
  readonly userAgent?: string | null;
}

function toListItem(row: CustomerAccountRow): CustomerAccountListItem {
  return {
    publicId: row.publicId,
    name: row.name,
    email: row.email,
    phone: row.phone,
    status: row.status,
    emailVerified: row.emailVerifiedAt !== null,
    lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listCustomerAccounts(
  searchParams: RawSearchParams,
): Promise<PaginatedResult<CustomerAccountListItem>> {
  const result = await accountRepository.list(
    {
      search: resolveSearchTerm(searchParams),
      status: resolveAllowedValue(searchParams, TABLE_QUERY_KEYS.STATUS, RECORD_STATUS_VALUES),
    },
    resolvePagination(searchParams),
    resolveSort(searchParams, CUSTOMER_ACCOUNT_SORT_FIELDS, "createdAt"),
  );

  return { items: result.items.map(toListItem), meta: result.meta };
}

export async function setCustomerAccountStatus(
  publicId: string,
  status: RecordStatus,
  actor: ActorContext,
  meta: AuditMeta = {},
): Promise<CustomerAccountListItem> {
  const existing = await accountRepository.findByPublicId(publicId);
  if (!existing) {
    throw new NotFoundError(ERROR_MESSAGES.NOT_FOUND);
  }
  if (existing.status === status) {
    return toListItem(existing);
  }

  const updated = await accountRepository.setStatus(publicId, status);
  const activating = status === RECORD_STATUS.ACTIVE;

  await auditRepository.record({
    action: activating ? AUDIT_ACTIONS.ACTIVATE : AUDIT_ACTIONS.DEACTIVATE,
    actorUserId: actor.userId,
    actorEmail: actor.user.email,
    actorName: formatFullName(actor.user.firstName, actor.user.lastName),
    entityType: ENTITY_TYPE,
    entityId: updated.id,
    entityPublicId: updated.publicId,
    summary: `${activating ? "Activated" : "Deactivated"} storefront account ${updated.email}`,
    changes: { status: { from: existing.status, to: status } },
    ipAddress: actor.ipAddress,
    userAgent: meta.userAgent ?? null,
  });

  return toListItem(updated);
}

export async function exportCustomerAccounts(
  filters: ExportCustomerAccountsInput,
): Promise<CustomerAccountExportResult> {
  const { rows, total } = await accountRepository.listMatching(
    { search: filters.search, status: filters.status },
    EXPORT_MAX_ROWS,
    { sortBy: "name", sortDir: "asc" },
  );

  const csv = toCsv(
    ["Name", "Email", "Phone", "Email verified", "Status", "Last sign-in", "Registered"],
    rows.map((row) => [
      row.name,
      row.email,
      row.phone,
      row.emailVerifiedAt ? "Yes" : "No",
      RECORD_STATUS_LABELS[row.status],
      row.lastLoginAt ? formatDate(row.lastLoginAt) : "",
      formatDate(row.createdAt),
    ]),
  );

  return {
    csv,
    filename: `storefront-accounts-${formatDate(new Date()).replace(/\s+/g, "-").toLowerCase()}.csv`,
    rowCount: rows.length,
    truncated: total > rows.length,
  };
}
