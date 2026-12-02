import "server-only";

import { getPrisma } from "@/lib/prisma";
import type { AddressInput } from "@/lib/validation";

const MAX_ADDRESSES = 10;

export const customerAddressRepository = {
  list(accountId: number) {
    return getPrisma().customerAddress.findMany({
      where: { customerAccountId: accountId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  },

  count(accountId: number) {
    return getPrisma().customerAddress.count({ where: { customerAccountId: accountId } });
  },

  maxAddresses: MAX_ADDRESSES,

  /** Creates an address; the first one, or one flagged default, becomes the default. */
  async create(accountId: number, input: AddressInput) {
    const prisma = getPrisma();
    return prisma.$transaction(async (tx) => {
      const existing = await tx.customerAddress.count({ where: { customerAccountId: accountId } });
      const makeDefault = input.isDefault || existing === 0;
      if (makeDefault) {
        await tx.customerAddress.updateMany({
          where: { customerAccountId: accountId, isDefault: true },
          data: { isDefault: false },
        });
      }
      return tx.customerAddress.create({
        data: {
          customerAccountId: accountId,
          label: input.label || null,
          recipient: input.recipient,
          phone: input.phone,
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2 || null,
          city: input.city,
          state: input.state,
          postalCode: input.postalCode,
          isDefault: makeDefault,
        },
      });
    });
  },

  /** Scoped by owner, so a public id from another account matches nothing. */
  async delete(accountId: number, publicId: string): Promise<boolean> {
    const prisma = getPrisma();
    return prisma.$transaction(async (tx) => {
      const target = await tx.customerAddress.findFirst({
        where: { publicId, customerAccountId: accountId },
      });
      if (!target) return false;
      await tx.customerAddress.delete({ where: { id: target.id } });
      if (target.isDefault) {
        const next = await tx.customerAddress.findFirst({
          where: { customerAccountId: accountId },
          orderBy: { createdAt: "desc" },
        });
        if (next) await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
      }
      return true;
    });
  },

  async setDefault(accountId: number, publicId: string): Promise<boolean> {
    const prisma = getPrisma();
    return prisma.$transaction(async (tx) => {
      const target = await tx.customerAddress.findFirst({
        where: { publicId, customerAccountId: accountId },
      });
      if (!target) return false;
      await tx.customerAddress.updateMany({
        where: { customerAccountId: accountId, isDefault: true },
        data: { isDefault: false },
      });
      await tx.customerAddress.update({ where: { id: target.id }, data: { isDefault: true } });
      return true;
    });
  },
};
