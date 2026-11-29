import { createHash, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./client";

/**
 * Models that belong to a store. Every query touching one of these tables is
 * transparently scoped to a single tenant — this is the enforcement point for
 * Mira's hard multi-tenant isolation guarantee.
 */
export const TENANT_SCOPED_MODELS = [
  "TenantMember",
  "StoreConnection",
  "Product",
  "Customer",
  "Cart",
  "Order",
  "Conversation",
  "Message",
  "CustomerMemory",
  "ConsentRecord",
  "ProductImport",
  "AnalyticsEvent",
] as const;

const scoped = new Set<string>(TENANT_SCOPED_MODELS);

type Operation =
  | "findUnique"
  | "findUniqueOrThrow"
  | "findFirst"
  | "findFirstOrThrow"
  | "findMany"
  | "count"
  | "aggregate"
  | "groupBy"
  | "create"
  | "createMany"
  | "createManyAndReturn"
  | "update"
  | "updateMany"
  | "upsert"
  | "delete"
  | "deleteMany";

/**
 * Returns a Prisma client bound to one store. Queries on tenant-owned models
 * get `where.tenantId` / `data.tenantId` injected automatically, and the
 * caller-supplied value (if any) is overridden, so cross-tenant reads and
 * writes are impossible through this client.
 *
 * @example
 * const db = tenantDb(tenant.id);
 * await db.product.findMany();            // only this store's products
 * await db.product.create({ data: {...} }); // tenantId injected
 */
export function tenantDb(tenantId: string) {
  if (!tenantId || typeof tenantId !== "string") {
    throw new Error("[mira/db] tenantDb() requires a valid tenantId");
  }

  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({
          model,
          operation,
          args,
          query,
        }: {
          model?: string;
          operation: string;
          args: unknown;
          query: (args: unknown) => Promise<unknown>;
        }) {
          if (!model || !scoped.has(model)) return query(args);

          const op = operation as Operation;
          const a: Record<string, any> = { ...(args as Record<string, any> ?? {}) };

          const whereScoped: Operation[] = [
            "findUnique",
            "findUniqueOrThrow",
            "findFirst",
            "findFirstOrThrow",
            "findMany",
            "count",
            "aggregate",
            "groupBy",
            "updateMany",
            "deleteMany",
          ];
          const uniqueScoped: Operation[] = ["update", "delete", "upsert"];

          if (whereScoped.includes(op) || uniqueScoped.includes(op)) {
            a.where = { ...(a.where ?? {}), tenantId };
          }
          if (op === "create" || op === "upsert") {
            a.data = { ...(a.data ?? {}), tenantId };
          }
          if (op === "createMany" || op === "createManyAndReturn") {
            a.data = Array.isArray(a.data)
              ? a.data.map((row: any) => ({ ...row, tenantId }))
              : { ...(a.data ?? {}), tenantId };
          }

          return query(a as never);
        },
      },
    },
  });
}

export type TenantClient = ReturnType<typeof tenantDb>;

/** Convenience alias used by API route handlers. */
export const forTenant = tenantDb;

/** Resolve a tenant id from a slug or an id, without exposing other tenants. */
export async function resolveTenant(identifier: string) {
  return prisma.tenant.findFirst({
    where: { OR: [{ id: identifier }, { slug: identifier }] },
    select: {
      id: true,
      slug: true,
      name: true,
      domain: true,
      brandName: true,
      plan: true,
      status: true,
      branding: true,
      settings: true,
    },
  });
}

export type PublicTenant = NonNullable<Awaited<ReturnType<typeof resolveTenant>>>;

/** Verify a widget API key against the stored hash (timing-safe compare). */
export async function verifyTenantApiKey(tenantId: string, presentedKey: string) {
  const record = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { apiKeyHash: true },
  });
  if (!record?.apiKeyHash || !presentedKey) return false;
  const a = createHash("sha256").update(presentedKey).digest();
  const b = Buffer.from(record.apiKeyHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function hashTenantApiKey(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export { prisma, type Prisma };
