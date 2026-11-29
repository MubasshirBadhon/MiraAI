import type { NextRequest } from "next/server";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { recordConsent, resolveTenant, tenantDb, updateConversationState } from "@mira/database";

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
  await recordConsent(db, {
    sessionId,
    customerId: body.customerId ? String(body.customerId) : undefined,
    type: body.consent === "LOGGED_IN" ? "LOGGED_IN" : "EXPLICIT",
    granted: body.consent !== "DECLINED",
    ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    userAgent: request.headers.get("user-agent")?.slice(0, 300) || undefined,
  });

  const conversation = await db.conversation.findFirst({ where: { sessionId } });
  if (conversation) {
    await updateConversationState(db, conversation.id, {
      consent: body.consent === "LOGGED_IN" ? "LOGGED_IN" : "EXPLICIT",
      customerId: body.customerId ? String(body.customerId) : undefined,
    });
  }

  return jsonOk({ ok: true }, request);
}
