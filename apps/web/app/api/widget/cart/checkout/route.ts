import type { NextRequest } from "next/server";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { storeFrontUrl } from "@/lib/branding";
import { resolveTenant, tenantDb } from "@mira/database";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400, request);
  const tenantId = String(body.tenantId || request.headers.get("x-mira-tenant") || "");
  const sessionId = String(body.sessionId || "").slice(0, 120);
  if (!tenantId || !sessionId) return jsonError("tenantId and sessionId are required", 400, request);

  const tenant = await resolveTenant(tenantId);
  if (!tenant) return jsonError("Store not found", 404, request);
  const db = tenantDb(tenant.id);
  const cart = await db.cart.findFirst({ where: { sessionId, status: "OPEN" } });
  if (!cart) return jsonError("Your cart is empty", 404, request);

  const settings = (tenant.settings as Record<string, any>) || {};
  const base = settings.checkoutUrl ? String(settings.checkoutUrl) : storeFrontUrl(tenant);
  const checkoutUrl = settings.checkoutUrl ? base : `${base.replace(/\/$/, "")}/checkout`;

  return jsonOk({ ok: true, checkoutUrl, subtotal: Number(cart.subtotal) }, request);
}
