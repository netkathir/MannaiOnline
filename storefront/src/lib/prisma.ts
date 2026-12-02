import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { env } from "@/config/env";
import { PrismaClient } from "@generated/prisma/client";

const globalForPrisma = globalThis as unknown as { storefrontPrisma?: PrismaClient };

function create(): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL, max: 5 }),
    log: ["error"],
  });
}

export function getPrisma(): PrismaClient {
  globalForPrisma.storefrontPrisma ??= create();
  return globalForPrisma.storefrontPrisma;
}
