import { z } from "zod";

import { RECORD_STATUS_VALUES } from "@/constants/status";
import { publicIdSchema } from "@/validations/fields";

export const customerAccountPublicIdSchema = z.object({ publicId: publicIdSchema });

export const exportCustomerAccountsSchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(RECORD_STATUS_VALUES).optional(),
});
export type ExportCustomerAccountsInput = z.infer<typeof exportCustomerAccountsSchema>;
