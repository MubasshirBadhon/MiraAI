import { getCurrentTenant } from "@/lib/auth";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { prisma } from "@mira/database";

export const runtime = "nodejs";

export async function PATCH(request: Request) {
  const tenant = await getCurrentTenant();
  if (!tenant) return jsonError("Unauthorized", 401);
  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400);

  const branding = typeof body.branding === "object" && body.branding ? body.branding : {};
  const settings = typeof body.settings === "object" && body.settings ? body.settings : {};

  const updated = await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      name: String(body.name || tenant.name).slice(0, 100),
      domain: body.domain ? String(body.domain).slice(0, 200) : null,
      brandName: String(body.brandName || tenant.brandName).slice(0, 40),
      branding: branding as any,
      settings: settings as any,
    },
  });

  return jsonOk({ ok: true, tenant: { id: updated.id, name: updated.name, brandName: updated.brandName } });
}
