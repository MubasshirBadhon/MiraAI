import { NextResponse, type NextRequest } from "next/server";
import { buildAiConfig } from "@/lib/branding";
import { corsHeaders, jsonError, jsonOk, rateLimit, readJson } from "@/lib/api";
import {
  appendMessage,
  getOrCreateConversation,
  listMemories,
  recordEvent,
  resolveTenant,
  tenantDb,
  updateConversationState,
  upsertMemory,
} from "@mira/database";
import {
  DEFAULT_BUYING_STYLE,
  buildScopeKey,
  inferPreferences,
  mergeStyle,
  runSalesEngine,
  type BudgetState,
  type ConversationTurn,
  type SalesProduct,
} from "@mira/ai";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

const num = (value: unknown, fallback = 0): number => {
  // Prisma Decimal objects expose toNumber(); handle them explicitly so a
  // Decimal never turns into NaN when converting to a JS number.
  if (value && typeof value === "object" && typeof (value as any).toNumber === "function") {
    return (value as any).toNumber();
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export async function POST(request: NextRequest) {
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400, request);

  const tenantId = String(body.tenantId || request.headers.get("x-mira-tenant") || "");
  const sessionId = String(body.sessionId || "").slice(0, 120);
  const message = String(body.message || "").trim().slice(0, 2000);
  // Photos are accepted as small, browser-resized data URLs. They are stored
  // with the turn for the merchant's records; MVP replies acknowledge them
  // without claiming to analyse their contents.
  const image =
    typeof body.image === "string" &&
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(body.image) &&
    body.image.length < 2_000_000
      ? body.image
      : null;
  if (!tenantId || !sessionId || !message) {
    return jsonError("tenantId, sessionId and message are required", 400, request);
  }

  const tenant = await resolveTenant(tenantId);
  if (!tenant) return jsonError("Store not found", 404, request);
  if (tenant.status === "SUSPENDED" || tenant.status === "CANCELLED") {
    return jsonError("This store is not active", 403, request);
  }

  const limited = rateLimit(`${tenant.id}:${sessionId}`, 60, 60_000);
  if (!limited.ok) return jsonError("Too many messages — slow down a little", 429, request);

  const db = tenantDb(tenant.id);
  const customerId = body.customerId ? String(body.customerId).slice(0, 120) : null;
  const scopeKey = buildScopeKey(customerId, sessionId);

  const conversation = await getOrCreateConversation(db, {
    sessionId,
    customerId,
    consent: body.consent === "granted" || body.consent === "EXPLICIT" ? "EXPLICIT" : "GUEST",
    currency: String(body.budget?.currency || "USD"),
  });

  if (tenant.plan === "FREE") {
    const monthly = await db.analyticsEvent.count({
      where: { type: "chat", createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } },
    });
    if (monthly >= num(process.env.FREE_PLAN_MESSAGE_LIMIT, 250)) {
      return jsonError("This store has reached its free monthly message limit", 429, request);
    }
  }

  const rawBudget = body.budget && typeof body.budget === "object" ? body.budget : {};
  const clientLimit = rawBudget.limit === null || rawBudget.limit === undefined
    ? null
    : num(rawBudget.limit, 0) || null;
  const dbLimit = conversation.budget === null ? null : num(conversation.budget, 0);
  const limit = clientLimit ?? dbLimit;
  const spent = num(rawBudget.spent ?? conversation.spent, 0);
  const budget: BudgetState = {
    limit,
    spent,
    remaining: limit === null ? null : Math.max(0, limit - spent),
    currency: String(rawBudget.currency || conversation.currency || "USD"),
  };

  const [productRows, memories, turnCount] = await Promise.all([
    db.product.findMany({ where: { active: true }, take: 200, orderBy: { price: "desc" } }),
    listMemories(db, scopeKey),
    db.message.count({ where: { conversationId: conversation.id } }),
  ]);

  const products: SalesProduct[] = productRows.map((p: any) => ({
    id: p.id,
    title: p.title,
    description: p.description,
    price: num(p.price),
    compareAtPrice: p.compareAtPrice ? num(p.compareAtPrice) : null,
    currency: p.currency,
    imageUrl: p.imageUrl,
    url: p.url,
    sku: p.sku,
    rating: p.rating,
    reviewCount: p.reviewCount,
    stock: p.stock,
    tags: p.tags,
    categories: p.categories,
    featured: p.featured,
  }));

  const style = {
    ...DEFAULT_BUYING_STYLE,
    ...((conversation.buyingStyle as Record<string, unknown>) ?? {}),
  } as typeof DEFAULT_BUYING_STYLE;

  const history: ConversationTurn[] = Array.isArray(body.history)
    ? body.history
        .filter((h: any) => h && ["user", "assistant"].includes(h.role))
        .slice(-12)
        .map((h: any) => ({ role: h.role, content: String(h.content || "").slice(0, 2000) }))
    : [];

  const config = buildAiConfig(tenant);
  const result = await runSalesEngine({
    tenantId: tenant.id,
    sessionId,
    message,
    history,
    products,
    budget,
    style,
    config,
    recommendedProductIds: Array.isArray(body.recommendedProductIds)
      ? body.recommendedProductIds.map(String).slice(-12)
      : [],
    memories,
    hasImage: Boolean(image),
    customer: null,
    turnIndex: turnCount,
  });

  // Persist the turn and learn preferences. All writes go through the
  // tenant-bound client, so no other store can observe this data.
  const preference = inferPreferences(message, style, memories);
  const mergedStyle = mergeStyle(style as unknown as Record<string, unknown>, preference.style);

  await Promise.all([
    appendMessage(db, {
      conversationId: conversation.id,
      role: "USER",
      content: message,
      actions: image ? { image } : undefined,
    }),
    appendMessage(db, {
      conversationId: conversation.id,
      role: "ASSISTANT",
      content: result.reply,
      recommendation: result.recommendation,
      actions: result.actions,
      techniques: result.techniques,
      tokensUsed: result.meta.tokensUsed,
    }),
    recordEvent(db, { conversationId: conversation.id, type: "chat", payload: { fallback: result.meta.fallback } }),
    recordEvent(db, {
      conversationId: conversation.id,
      type: result.recommendation ? "recommendation" : "qualification",
      payload: {
        productId: result.recommendation?.productId ?? null,
        price: result.recommendation?.price ?? null,
        technique: result.techniques[0] ?? null,
      },
    }),
  ]);

  await Promise.all([
    updateConversationState(db, conversation.id, {
      budget: result.budget.limit,
      spent: result.budget.spent,
      buyingStyle: mergedStyle,
    }),
    ...Object.entries(preference.memories).map(([key, value]) =>
      upsertMemory(db, { scopeKey, customerId, key, value, confidence: 0.7, source: "conversation" }),
    ),
  ]);

  return jsonOk({ ...result, conversationId: conversation.id }, request);
}
