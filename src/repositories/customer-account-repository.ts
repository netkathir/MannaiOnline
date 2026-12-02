import "server-only";

import type { RecordStatus } from "@/constants/status";
import { buildPaginatedResult } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { PaginatedResult, PaginationParams, SortParams } from "@/types/pagination";
import { NOT_DELETED, contains, findPageAndTotal, orderByWithTiebreak } from "./base";
import { withPrismaErrors } from "./prisma-errors";
import type { Prisma } from "@generated/prisma/client";

/**
 * Storefront customer accounts. The admin only reads and changes status; accounts
 * are created and edited by the customers themselves in the storefront app.
 */

const LIST_SELECT = {
  id: true,
  publicId: true,
  name: true,
  email: true,
  phone: true,
  status: true,
  emailVerifiedAt: true,
  lastLoginAt: true,
  createdAt: true,
} satisfies Prisma.CustomerAccountSelect;

export type CustomerAccountRow = Prisma.CustomerAccountGetPayload<{ select: typeof LIST_SELECT }>;

export const CUSTOMER_ACCOUNT_SORT_FIELDS = [
  "name",
  "email",
  "status",
  "lastLoginAt",
  "createdAt",
] as const;
export type CustomerAccountSortField = (typeof CUSTOMER_ACCOUNT_SORT_FIELDS)[number];

export interface CustomerAccountFilters {
  readonly search?: string | undefined;
  readonly status?: RecordStatus | undefined;
}

function listWhere(filters: CustomerAccountFilters): Prisma.CustomerAccountWhereInput {
  const where: Prisma.CustomerAccountWhereInput = { ...NOT_DELETED };

  if (filters.status) {
    where.status = filters.status;
  }

  const term = filters.search?.trim();
  if (term) {
    where.OR = [{ name: contains(term) }, { email: contains(term) }, { phone: contains(term) }];
  }

  return where;
}

export async function list(
  filters: CustomerAccountFilters,
  pagination: PaginationParams,
  sort: SortParams<CustomerAccountSortField>,
): Promise<PaginatedResult<CustomerAccountRow>> {
  const where = listWhere(filters);

  const [items, total] = await withPrismaErrors("customerAccount.list", () =>
    findPageAndTotal(
      prisma.customerAccount.findMany({
        where,
        select: LIST_SELECT,
        orderBy: orderByWithTiebreak(sort.sortBy, sort.sortDir),
        skip: pagination.skip,
        take: pagination.take,
      }),
      prisma.customerAccount.count({ where }),
    ),
  );

  return buildPaginatedResult(items, total, pagination);
}

export async function listMatching(
  filters: CustomerAccountFilters,
  take: number,
  sort: SortParams<CustomerAccountSortField>,
): Promise<{ rows: CustomerAccountRow[]; total: number }> {
  const where = listWhere(filters);

  const [rows, total] = await withPrismaErrors("customerAccount.listMatching", () =>
    findPageAndTotal(
      prisma.customerAccount.findMany({
        where,
        select: LIST_SELECT,
        orderBy: orderByWithTiebreak(sort.sortBy, sort.sortDir),
        take,
      }),
      prisma.customerAccount.count({ where }),
    ),
  );

  return { rows, total };
}

export function findByPublicId(publicId: string): Promise<CustomerAccountRow | null> {
  return withPrismaErrors("customerAccount.findByPublicId", () =>
    prisma.customerAccount.findFirst({ where: { publicId, ...NOT_DELETED }, select: LIST_SELECT }),
  );
}

/**
 * Deactivation also bumps `tokenVersion`, so any session cookie the customer
 * already holds stops working even if the storefront's status check is bypassed.
 */
export function setStatus(publicId: string, status: RecordStatus): Promise<CustomerAccountRow> {
  return withPrismaErrors("customerAccount.setStatus", () =>
    prisma.customerAccount.update({
      where: { publicId },
      data: {
        status,
        ...(status === "INACTIVE" ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: LIST_SELECT,
    }),
  );
}
