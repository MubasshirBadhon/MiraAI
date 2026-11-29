import { getCurrentTenant } from "@/lib/auth";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { WooCommerceConnector } from "@mira/connectors";
import { tenantDb } from "@mira/database";

export const runtime = "nodejs";

export async function GET() {
  const tenant = await getCurrentTenant();
  if (!tenant) return jsonError("Unauthorized", 401);
  const db = tenantDb(tenant.id);
  const connections = await db.storeConnection.findMany({ orderBy: { createdAt: "desc" } });
  return jsonOk({
    connections: connections.map((c: any) => ({
      id: c.id,
      platform: c.platform,
      name: c.name,
      apiBaseUrl: c.apiBaseUrl,
      status: c.status,
      lastSyncedAt: c.lastSyncedAt,
      lastError: c.lastError,
      credentials: Object.fromEntries(
        Object.keys((c.credentials as Record<string, unknown>) || {}).map((key) => [key, "••••••••"]),
      ),
    })),
  });
}

export async function POST(request: Request) {
  const tenant = await getCurrentTenant();
  if (!tenant) return jsonError("Unauthorized", 401);
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const platform = String(body.platform || "WOOCOMMERCE").toUpperCase();
  if (platform !== "WOOCOMMERCE" && platform !== "CUSTOM") {
    return jsonError("Unsupported platform", 400);
  }

  const db = tenantDb(tenant.id);
  let connection = await db.storeConnection.findFirst({ where: { platform: platform as any } });
  const credentials = {
    consumerKey: String(body.consumerKey || ""),
    consumerSecret: String(body.consumerSecret || ""),
    currency: String(body.currency || "USD"),
  };

  if (platform === "WOOCOMMERCE") {
    const connector = new WooCommerceConnector({
      baseUrl: String(body.baseUrl || ""),
      consumerKey: credentials.consumerKey,
      consumerSecret: credentials.consumerSecret,
      currency: credentials.currency,
    });
    const test = await connector.testConnection();
    if (!test.ok) return jsonError(`Could not connect: ${test.message}`, 400);
  }

  const data = {
    tenantId: tenant.id,
    platform: platform as any,
    name: String(body.name || tenant.name),
    apiBaseUrl: String(body.baseUrl || "") || null,
    credentials: credentials as any,
    status: "CONNECTED" as const,
    lastError: null,
  };

  if (connection) {
    connection = await db.storeConnection.update({ where: { id: connection.id }, data });
  } else {
    connection = await db.storeConnection.create({ data: data as any });
  }

  return jsonOk({ ok: true, connection: { id: connection.id, status: connection.status, platform: connection.platform } });
}
