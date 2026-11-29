import type { NextRequest } from "next/server";
import { publicWidgetConfig } from "@/lib/branding";
import { jsonError, jsonOk } from "@/lib/api";
import { resolveTenant } from "@mira/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const identifier =
    request.nextUrl.searchParams.get("tenantId") ||
    request.nextUrl.searchParams.get("tenant") ||
    request.headers.get("x-mira-tenant") ||
    "";
  if (!identifier) return jsonError("tenantId is required", 400, request);

  const tenant = await resolveTenant(identifier);
  if (!tenant) return jsonError("Store not found", 404, request);
  return jsonOk(publicWidgetConfig(tenant), request);
}
