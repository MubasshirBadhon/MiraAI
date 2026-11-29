import type { NextRequest } from "next/server";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { storeFrontUrl } from "@/lib/branding";
import { recordEvent, resolveTenant, tenantDb } from "@mira/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CartItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
}

/** Adds one unit of a product to the shopper's Mira cart (tenant-isolated). */
export async function POST(request: NextRequest) {
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400, request);
  const tenantId = String(body.tenantId || request.headers.get("x-mira-tenant") || "");
  const sessionId = String(body.sessionId || "").slice(0, 120);
  const productId = String(body.productId || "");
  const quantity = Math.min(10, Math.max(1, Number(body.quantity) || 1));
  if (!tenantId || !sessionId || !productId) {
    return jsonError("tenantId, sessionId and productId are required", 400, request);
  }

  const tenant = await resolveTenant(tenantId);
  if (!tenant) return jsonError("Store not found", 404, request);
  const db = tenantDb(tenant.id);

  const product = await db.product.findFirst({ where: { id: productId } });
  if (!product || !product.active) return jsonError("Product not available", 404, request);

  let cart = await db.cart.findFirst({ where: { sessionId, status: "OPEN" } });
  const existing: CartItem[] = (cart?.items as unknown as CartItem[]) || [];
  const index = existing.findIndex((item) => item.productId === productId);
  if (index >= 0) {
    existing[index] = { ...existing[index]!, quantity: existing[index]!.quantity + quantity };
  } else {
    existing.push({
      productId,
      title: product.title,
      price: Number(product.price),
      quantity,
      imageUrl: product.imageUrl,
    });
  }
  const subtotal = existing.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (cart) {
    cart = await db.cart.update({
      where: { id: cart.id },
      data: { items: existing as any, subtotal, currency: product.currency, customerId: body.customerId || undefined },
    });
  } else {
    cart = await db.cart.create({
      data: {
        tenantId: tenant.id,
        sessionId,
        customerId: body.customerId ? String(body.customerId) : null,
        items: existing as any,
        subtotal,
        currency: product.currency,
        budget: body.budget?.limit ? Number(body.budget.limit) : null,
        status: "OPEN",
      },
    });
  }

  const conversation = await db.conversation.findFirst({ where: { sessionId } });
  if (conversation) {
    await db.conversation.update({ where: { id: conversation.id }, data: { spent: subtotal } });
  }
  await recordEvent(db, {
    conversationId: conversation?.id,
    type: "add_to_cart",
    payload: { productId, quantity, subtotal },
  });

  const settings = (tenant.settings as Record<string, any>) || {};
  const base = settings.checkoutUrl ? String(settings.checkoutUrl) : storeFrontUrl(tenant);
  const checkoutUrl = settings.checkoutUrl
    ? base
    : `${base.replace(/\/$/, "")}/checkout`;

  return jsonOk({
    ok: true,
    cartId: cart.id,
    itemCount: existing.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    checkoutUrl,
  }, request);
}
