import {
  DEFAULT_AI_CONFIG,
  SALES_TECHNIQUES,
  type SalesTechnique,
  type TenantAiConfig,
} from "@mira/ai";
import type { Tenant } from "@prisma/client";

type JsonRecord = Record<string, any>;

const asRecord = (value: unknown): JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? (value as JsonRecord) : {};

/** Build the engine + widget config from a tenant's stored branding/settings. */
export function buildAiConfig(tenant: Pick<Tenant, "brandName" | "branding" | "settings">): TenantAiConfig {
  const branding = asRecord(tenant.branding);
  const settings = asRecord(tenant.settings);
  const techniques = Array.isArray(settings.techniques)
    ? (settings.techniques.filter((t: string) =>
        (SALES_TECHNIQUES as readonly string[]).includes(t),
      ) as SalesTechnique[])
    : DEFAULT_AI_CONFIG.techniques;

  return {
    name: String(tenant.brandName || branding.name || DEFAULT_AI_CONFIG.name),
    personality: String(branding.personality || DEFAULT_AI_CONFIG.personality),
    greeting: String(branding.greeting || DEFAULT_AI_CONFIG.greeting),
    currency: String(settings.currency || branding.currency || DEFAULT_AI_CONFIG.currency),
    techniques: techniques.length ? techniques : DEFAULT_AI_CONFIG.techniques,
    autoMinimize: branding.autoMinimize !== false,
    primaryColor: String(branding.primaryColor || DEFAULT_AI_CONFIG.primaryColor),
    avatar: String(branding.avatar || DEFAULT_AI_CONFIG.avatar),
  };
}

export function publicWidgetConfig(tenant: Pick<Tenant, "id" | "brandName" | "branding" | "settings">) {
  const ai = buildAiConfig(tenant);
  const branding = asRecord(tenant.branding);
  const settings = asRecord(tenant.settings);
  return {
    tenantId: tenant.id,
    name: ai.name,
    avatar: ai.avatar,
    primaryColor: ai.primaryColor,
    greeting: ai.greeting,
    position: String(branding.position || "bottom-right"),
    autoMinimize: ai.autoMinimize,
    requireConsent: settings.requireConsent !== false,
    currency: ai.currency,
    /** Voice recognition runs on the shopper's device; off by default in MVP. */
    voice: branding.voice === true || settings.voice === true,
  };
}

export function storeFrontUrl(tenant: Pick<Tenant, "domain">): string {
  if (!tenant.domain) return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return /^https?:\/\//.test(tenant.domain) ? tenant.domain : `https://${tenant.domain}`;
}
