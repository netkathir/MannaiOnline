import type { ServicePincode } from "@/types/commerce";

/** Delivery areas are managed by the Administrator; none are built into the app. */

export const PINCODE_PATTERN = /^[1-9][0-9]{5}$/;

export const NOT_SERVICEABLE_MESSAGE = "Sorry, delivery service is not available in your area.";

/** True only for a PIN code that is configured and Active. */
export const isServiceablePincode = (pincode: string, list: readonly ServicePincode[]): boolean =>
  list.some((p) => p.pincode === pincode.trim() && p.status === "Active");
