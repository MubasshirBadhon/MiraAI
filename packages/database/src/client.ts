import { PrismaClient } from "@prisma/client";

/**
 * Single PrismaClient instance, cached on globalThis so Next.js hot reload and
 * serverless invocations never exhaust the connection pool.
 */
const globalForPrisma = globalThis as unknown as { miraPrisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.miraPrisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.miraPrisma = prisma;

export async function disconnect(): Promise<void> {
  await prisma.$disconnect();
}
