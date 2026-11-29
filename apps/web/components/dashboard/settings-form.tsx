"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { SALES_TECHNIQUES, type SalesTechnique } from "@mira/ai";
import { cn } from "@/lib/utils";

export interface SettingsValues {
  name: string;
  domain: string;
  brandName: string;
  branding: Record<string, any>;
  settings: Record<string, any>;
}

const techniqueLabels: Record<string, string> = {
  SCARCITY: "Scarcity", SOCIAL_PROOF: "Social proof", FUTURE_PACING: "Future pacing",
  LOSS_AVERSION: "Loss aversion", ANCHORING: "Anchoring", AUTHORITY: "Authority",
  URGENCY: "Urgency", RECIPROCITY: "Reciprocity",
};

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const router = useRouter();
  const [values, setValues] = useState<SettingsValues>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const setBranding = (key: string, value: unknown) =>
    setValues((v) => ({ ...v, branding: { ...v.branding, [key]: value } }));
  const setSetting = (key: string, value: unknown) =>
    setValues((v) => ({ ...v, settings: { ...v.settings, [key]: value } }));

  async function save() {
    setSaving(true);
    setSaved(false);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (response.ok) { setSaved(true); router.refresh(); }
    } finally { setSaving(false); }
  }

  const techniques: SalesTechnique[] = Array.isArray(values.settings.techniques) ? values.settings.techniques : [];
  const toggleTechnique = (t: SalesTechnique) =>
    setSetting("techniques", techniques.includes(t) ? techniques.filter((x) => x !== t) : [...techniques, t]);

  return (
    <div className="space-y-6">
      <div className="surface p-6">
        <h2 className="font-semibold">Store details</h2>
        <p className="mt-1 text-xs text-muted-foreground">Used for the dashboard, checkout links and your widget.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><Label>Store name</Label><Input className="mt-2" value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} /></div>
          <div><Label>Store domain</Label><Input className="mt-2" placeholder="shop.example.com" value={values.domain} onChange={(e) => setValues({ ...values, domain: e.target.value })} /></div>
          <div><Label>Assistant name</Label><Input className="mt-2" value={values.brandName} onChange={(e) => setValues({ ...values, brandName: e.target.value })} /></div>
          <div><Label>Currency</Label><select className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" value={values.settings.currency || "USD"} onChange={(e) => setSetting("currency", e.target.value)}>
            {["USD", "EUR", "GBP", "CAD", "AUD", "JPY"].map((c) => <option key={c}>{c}</option>)}
          </select></div>
          <div className="sm:col-span-2"><Label>Custom checkout URL (optional)</Label><Input className="mt-2" placeholder="https://shop.example.com/checkout" value={values.settings.checkoutUrl || ""} onChange={(e) => setSetting("checkoutUrl", e.target.value)} /></div>
        </div>
      </div>

      <div className="surface p-6">
        <h2 className="font-semibold">Personality & appearance</h2>
        <p className="mt-1 text-xs text-muted-foreground">Make Mira sound and look like your brand.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><Label>Avatar (emoji or short text)</Label><Input className="mt-2" maxLength={8} value={values.branding.avatar || "🤖"} onChange={(e) => setBranding("avatar", e.target.value)} /></div>
          <div><Label>Primary colour</Label><div className="mt-2 flex gap-2"><input type="color" className="h-10 w-14 cursor-pointer rounded-lg border border-input bg-background p-1" value={values.branding.primaryColor || "#7C5CFC"} onChange={(e) => setBranding("primaryColor", e.target.value)} /><Input value={values.branding.primaryColor || "#7C5CFC"} onChange={(e) => setBranding("primaryColor", e.target.value)} /></div></div>
          <div className="sm:col-span-2"><Label>Greeting</Label><Input className="mt-2" value={values.branding.greeting || ""} onChange={(e) => setBranding("greeting", e.target.value)} /></div>
          <div className="sm:col-span-2"><Label>Personality</Label><Textarea className="mt-2" value={values.branding.personality || ""} onChange={(e) => setBranding("personality", e.target.value)} /></div>
          <div><Label>Widget position</Label><select className="mt-2 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" value={values.branding.position || "bottom-right"} onChange={(e) => setBranding("position", e.target.value)}><option value="bottom-right">Bottom right</option><option value="bottom-left">Bottom left</option></select></div>
          <div className="flex items-end"><label className="flex cursor-pointer items-center gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-violet-600" checked={values.branding.autoMinimize !== false} onChange={(e) => setBranding("autoMinimize", e.target.checked)} /> Auto-minimize after replies</label></div>
          <div className="flex items-end"><label className="flex cursor-pointer items-center gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-violet-600" checked={values.settings.requireConsent !== false} onChange={(e) => setSetting("requireConsent", e.target.checked)} /> Ask for memory consent</label></div>
          <div className="flex items-end"><label className="flex cursor-pointer items-center gap-2 pb-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-violet-600" checked={values.branding.voice === true} onChange={(e) => setBranding("voice", e.target.checked)} /> Voice input (uses shopper&apos;s device)</label></div>
        </div>
      </div>

      <div className="surface p-6">
        <h2 className="font-semibold">Persuasion techniques</h2>
        <p className="mt-1 text-xs text-muted-foreground">Mira uses at most one per reply, grounded in real catalogue data.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {SALES_TECHNIQUES.map((t) => {
            const active = techniques.includes(t);
            return (
              <button key={t} type="button" onClick={() => toggleTechnique(t)} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", active ? "border-violet-300 bg-violet-50 text-violet-700" : "border-border text-muted-foreground hover:bg-muted")}>
                {active && <Check className="h-3 w-3" />}{techniqueLabels[t]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes</Button>
        {saved && <span className="text-sm text-emerald-600">Saved — the widget picks up changes on its next load.</span>}
      </div>
    </div>
  );
}
