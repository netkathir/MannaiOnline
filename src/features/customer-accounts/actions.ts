"use server";

import { revalidatePath } from "next/cache";

import { SUCCESS_MESSAGES } from "@/constants/messages";
import { PERMISSIONS } from "@/constants/permissions";
import { ROUTES } from "@/constants/routes";
import { RECORD_STATUS } from "@/constants/status";
import { defineAction } from "@/lib/action";
import { getUserAgent } from "@/lib/request";
import * as accountService from "@/services/customer-account-service";
import {
  customerAccountPublicIdSchema,
  exportCustomerAccountsSchema,
} from "@/validations/customer-account";

export const activateCustomerAccountAction = defineAction({
  name: "customerAccounts.activate",
  permission: PERMISSIONS.STOREFRONT_ACCOUNTS.EDIT,
  schema: customerAccountPublicIdSchema,
  successMessage: SUCCESS_MESSAGES.ACTIVATED,
  handler: async (input, actor) => {
    const data = await accountService.setCustomerAccountStatus(
      input.publicId,
      RECORD_STATUS.ACTIVE,
      actor,
      { userAgent: await getUserAgent() },
    );
    revalidatePath(ROUTES.STOREFRONT_ACCOUNTS);
    return data;
  },
});

export const deactivateCustomerAccountAction = defineAction({
  name: "customerAccounts.deactivate",
  permission: PERMISSIONS.STOREFRONT_ACCOUNTS.EDIT,
  schema: customerAccountPublicIdSchema,
  successMessage: SUCCESS_MESSAGES.DEACTIVATED,
  handler: async (input, actor) => {
    const data = await accountService.setCustomerAccountStatus(
      input.publicId,
      RECORD_STATUS.INACTIVE,
      actor,
      { userAgent: await getUserAgent() },
    );
    revalidatePath(ROUTES.STOREFRONT_ACCOUNTS);
    return data;
  },
});

export const exportCustomerAccountsAction = defineAction({
  name: "customerAccounts.export",
  permission: PERMISSIONS.STOREFRONT_ACCOUNTS.EXPORT,
  schema: exportCustomerAccountsSchema,
  successMessage: SUCCESS_MESSAGES.EXPORTED,
  handler: async (input) => accountService.exportCustomerAccounts(input),
});
