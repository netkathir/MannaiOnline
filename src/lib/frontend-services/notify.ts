import type { CustomerNotification } from "@/types/commerce";

import { COLLECTIONS, nextId, nowIso, readCollection, writeCollection } from "./collections";

/**
 * Customer notifications (FSD portal module 19): transactional email
 * notifications and request-status communications.
 *
 * No email can leave the browser, so each notification is recorded in the
 * customer's inbox (Account → Notifications), keyed by their email address.
 * A real backend sends the email and keeps this record.
 */
export function notifyCustomer(
  email: string,
  notification: Pick<CustomerNotification, "category" | "title" | "message"> & { link?: string },
): void {
  const address = email.trim().toLowerCase();
  if (!address) return;
  const list = readCollection(COLLECTIONS.notifications);
  writeCollection(COLLECTIONS.notifications, [
    { id: nextId("NTF-", list), email: address, link: "", createdAt: nowIso(), read: false, ...notification },
    ...list,
  ]);
}
