import { randomBytes } from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { jsonError, jsonOk, readJson } from "@/lib/api";
import { hashTenantApiKey, prisma } from "@mira/database";

export const runtime = "nodejs";

/** Create a store workspace and return its one-time widget API key. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Sign in to create a store", 401);

  const body = await readJson<any>(request);
  if (!body) return jsonError("Invalid JSON body", 400);
  const name = String(body.name || "").trim().slice(0, 80);
  const slug = String(body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))
    .trim()
    .slice(0, 60);
  if (!name || !slug) return jsonError("Store name is required", 400);

  const exists = await prisma.tenant.findUnique({ where: { slug } });
  if (exists) return jsonError("That workspace slug is taken", 409);

  const apiKey = `mira_sk_${randomBytes(24).toString("hex")}`;
  const tenant = await prisma.tenant.create({
    data: {
      slug,
      name,
      domain: body.domain ? String(body.domain).slice(0, 200) : null,
      brandName: String(body.brandName || "Mira").slice(0, 40),
      apiKeyHash: hashTenantApiKey(apiKey),
      status: "TRIAL",
      branding: { primaryColor: "#7C5CFC", avatar: "🤖", autoMinimize: true },
      settings: { currency: "USD", requireConsent: true, techniques: ["SOCIAL_PROOF", "SCARCITY", "FUTURE_PACING"] },
      members: {
        create: { userId: user.id, email: user.email || "owner@mira.dev", role: "OWNER" },
      },
    },
  });

  return jsonOk({ ok: true, tenantId: tenant.id, slug: tenant.slug, apiKey }, undefined, 201);
}
