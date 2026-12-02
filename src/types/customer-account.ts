import type { RecordStatus } from "@/constants/status";

/** Client-safe projection of a storefront customer account. Never includes the password hash. */
export interface CustomerAccountListItem {
  readonly publicId: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly status: RecordStatus;
  readonly emailVerified: boolean;
  readonly lastLoginAt: string | null;
  readonly createdAt: string;
}

export interface CustomerAccountExportResult {
  readonly csv: string;
  readonly filename: string;
  readonly rowCount: number;
  readonly truncated: boolean;
}
