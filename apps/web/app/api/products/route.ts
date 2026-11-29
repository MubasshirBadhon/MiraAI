import { getCurrentTenant } from "@/lib/auth";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { importCatalogue, WooCommerceConnector } from "@mira/connectors";
import { tenantDb } from "@mira/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const tenant = await getCurrentTenant();
  if (!tenant) return jsonError("Unauthorized", 401);
  const db = tenantDb(tenant.id);
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  return jsonOk({ products, count: products.length });
}

/** Import products from CSV, JSON, or a connected WooCommerce store. */
export async function POST(request: Request) {
  const tenant = await getCurrentTenant();
  if (!tenant) return jsonError("Unauthorized", 401);
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const source = String(body.source || "csv").toLowerCase();
  const db = tenantDb(tenant.id);
  const importRow = await db.productImport.create({
    data: { tenantId: tenant.id, source: source.toUpperCase(), status: "PROCESSING" },
  });

  try {
    let result: { products: any[]; errors: any[]; skipped: number };

    if (source === "woocommerce") {
      const connection = await db.storeConnection.findFirst({
        where: { platform: "WOOCOMMERCE" },
        orderBy: { createdAt: "desc" },
      });
      if (!connection) throw new Error("No WooCommerce connection found. Connect your store first.");
      const credentials = (connection.credentials as Record<string, string>) || {};
      const connector = new WooCommerceConnector({
        baseUrl: String(connection.apiBaseUrl || ""),
        consumerKey: String(credentials.consumerKey || ""),
        consumerSecret: String(credentials.consumerSecret || ""),
        currency: String(credentials.currency || "USD"),
      });
      result = await connector.fetchProducts();
    } else if (source === "csv" || source === "json") {
      const content = String(body.content || "");
      if (!content.trim()) throw new Error("Product file content is required");
      result = importCatalogue(content, source);
    } else {
      throw new Error(`Unsupported import source: ${source}`);
    }

    const existing = await db.product.findMany({ select: { id: true, externalId: true } });
    const byExternalId = new Map(existing.map((p: any) => [p.externalId, p.id]));
    let imported = 0;

    for (const product of result.products) {
      const { externalId, ...data } = product;
      const found = byExternalId.get(externalId);
      if (found) {
        await db.product.update({ where: { id: found }, data });
      } else {
        await db.product.create({ data: { tenantId: tenant.id, ...data, externalId } });
      }
      imported++;
    }

    await db.storeConnection.updateMany({
      where: { platform: "WOOCOMMERCE" },
      data: { lastSyncedAt: new Date(), status: "CONNECTED", lastError: null },
    }).catch(() => undefined);

    await db.productImport.update({
      where: { id: importRow.id },
      data: {
        status: result.errors.length && imported === 0 ? "FAILED" : "COMPLETED",
        rowCount: result.products.length + result.errors.length,
        importedCount: imported,
        failedCount: result.errors.length,
        errors: result.errors.slice(0, 50) as any,
        completedAt: new Date(),
      },
    });

    return jsonOk({ ok: true, imported, errors: result.errors.slice(0, 20), skipped: result.skipped });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed";
    await db.productImport.update({
      where: { id: importRow.id },
      data: { status: "FAILED", errors: [{ message }] as any, completedAt: new Date() },
    }).catch(() => undefined);
    return jsonError(message, 500);
  }
}
