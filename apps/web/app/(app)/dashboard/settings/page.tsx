import { requireTenant } from "@/lib/auth";
import { SettingsForm } from "@/components/dashboard/settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const tenant = await requireTenant();
  const branding = (tenant.branding as Record<string, any>) || {};
  const settings = (tenant.settings as Record<string, any>) || {};
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tune Mira&apos;s voice, look and sales behaviour.</p>
      </div>
      <SettingsForm initial={{
        name: tenant.name,
        domain: tenant.domain || "",
        brandName: tenant.brandName,
        branding: {
          avatar: branding.avatar || "🤖",
          primaryColor: branding.primaryColor || "#7C5CFC",
          greeting: branding.greeting || "Hi! I'm Mira. What are you looking for today?",
          personality: branding.personality || "",
          position: branding.position || "bottom-right",
          autoMinimize: branding.autoMinimize !== false,
          voice: branding.voice === true,
        },
        settings: {
          currency: settings.currency || "USD",
          checkoutUrl: settings.checkoutUrl || "",
          requireConsent: settings.requireConsent !== false,
          techniques: settings.techniques || ["SOCIAL_PROOF", "SCARCITY", "FUTURE_PACING"],
        },
      }} />
    </div>
  );
}
