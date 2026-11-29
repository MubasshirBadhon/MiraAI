import { hashTenantApiKey, resolveTenant, tenantDb } from "@mira/database";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

/** Webhook receiver used by the WordPress/WooCommerce plugin. */
export async function POST(request: NextRequest) {
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const apiKey =
    request.headers.get("x-mira-api-key") ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ||
    "";
  const tenantId = String(body.tenantId || request.headers.get("x-mira-tenant") || "");
  if (!tenantId || !apiKey) return jsonError("tenantId and API key are required", 401);

  const tenant = await resolveTenant(tenantId);
  if (!tenant) return jsonError("Store not found", 404);

  // resolveTenant does not expose the hash; fetch it directly for verification.
  const { prisma } = await import("@mira/database/client");
  const record = await prisma.tenant.findUnique({ where: { id: tenant.id }, select: { apiKeyHash: true } });
  if (!record?.apiKeyHash || hashTenantApiKey(apiKey) !== record.apiKeyHash) {
    return jsonError("Invalid API key", 401);
  }

  const db = tenantDb(tenant.id);
  const type = String(body.type || "woocommerce.event").slice(0, 80);
  await db.analyticsEvent.create({
    data: {
      tenantId: tenant.id,
      type,
      payload: (body.payload ?? body) as any,
      conversationId: body.sessionId ? String(body.sessionId).slice(0, 120) : undefined,
    },
  });

  if (type === "order.created" && body.order?.id) {
    const externalId = String(body.order.id);
    const existing = await db.order.findFirst({ where: { externalId } });
    const data = {
      tenantId: tenant.id,
      externalId,
      total: Number(body.order.total) || 0,
      currency: String(body.order.currency || "USD"),
      status: "COMPLETED" as const,
      items: (body.order.items ?? []) as any,
      placedAt: new Date(),
    };
    if (existing) await db.order.update({ where: { id: existing.id }, data: { status: "COMPLETED", total: data.total } });
    else await db.order.create({ data });
  }

  return jsonOk({ ok: true });
}
