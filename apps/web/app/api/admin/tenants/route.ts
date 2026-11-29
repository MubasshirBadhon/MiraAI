import { randomBytes } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { hashTenantApiKey, prisma } from "@mira/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!isAdmin(user)) return jsonError("Admin access required", 403);

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          members: true,
          products: true,
          conversations: true,
          messages: true,
          orders: true,
        },
      },
    },
  });

  return jsonOk({
    tenants: tenants.map((t: any) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      domain: t.domain,
      plan: t.plan,
      status: t.status,
      createdAt: t.createdAt,
      hasApiKey: Boolean(t.apiKeyHash),
      counts: t._count,
    })),
  });
}

/** Suspend/activate a store, change its plan, or rotate its widget API key. */
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) return jsonError("Admin access required", 403);
  const body = await readJson<any>(request);
  if (!body?.tenantId) return jsonError("tenantId is required", 400);

  const data: Record<string, unknown> = {};
  if (body.status) data.status = String(body.status);
  if (body.plan) data.plan = String(body.plan);
  let plaintextKey: string | undefined;

  if (body.regenerateApiKey === true) {
    plaintextKey = `mira_sk_${randomBytes(24).toString("hex")}`;
    data.apiKeyHash = hashTenantApiKey(plaintextKey);
  }
  if (!Object.keys(data).length) return jsonError("Nothing to update", 400);

  const tenant = await prisma.tenant.update({ where: { id: String(body.tenantId) }, data: data as any });
  return jsonOk({ ok: true, tenantId: tenant.id, apiKey: plaintextKey });
}
