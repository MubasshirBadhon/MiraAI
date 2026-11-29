"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Check, Copy, KeyRound, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface AdminTenant {
  id: string;
  slug: string;
  name: string;
  domain: string | null;
  plan: string;
  status: string;
  hasApiKey: boolean;
  counts: { members: number; products: number; conversations: number; messages: number; orders: number };
}

interface Diagnostics {
  database: string;
  counts: { tenants: number; products: number; conversations: number; messages: number };
  ai: { provider: string; configured: boolean; model: string; mode: string };
  auth: { clerk: boolean; adminEmailsConfigured: boolean };
  widget: { appUrl: string; apiUrl: string; allowedOrigins: string };
}

export function AdminConsole({ initial }: { initial: AdminTenant[] }) {
  const router = useRouter();
  const [tenants, setTenants] = useState(initial);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<{ tenant: string; key: string } | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [diagError, setDiagError] = useState("");

  const loadDiagnostics = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/diagnostics");
      const data = await response.json();
      if (response.ok) setDiagnostics(data);
      else setDiagError(data.error || "Could not load diagnostics");
    } catch {
      setDiagError("Could not reach the server");
    }
  }, []);

  useEffect(() => { void loadDiagnostics(); }, [loadDiagnostics]);

  async function patch(tenantId: string, payload: Record<string, unknown>) {
    setBusy(tenantId);
    try {
      const response = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, ...payload }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Update failed");
      if (data.apiKey) setNewKey({ tenant: tenantId, key: data.apiKey });
      setTenants((rows) => rows.map((t) => {
        if (t.id !== tenantId) return t;
        return {
          ...t,
          status: payload.status ? String(payload.status) : t.status,
          plan: payload.plan ? String(payload.plan) : t.plan,
          hasApiKey: data.apiKey ? true : t.hasApiKey,
        };
      }));
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const filtered = tenants.filter((t) =>
    `${t.name} ${t.slug} ${t.domain || ""}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface p-6">
          <div className="flex items-center gap-2"><Activity className="h-5 w-5 text-violet-600" /><h2 className="font-semibold">System diagnostics</h2></div>
          {diagError && <p className="mt-4 text-sm text-red-600">{diagError}</p>}
          {!diagnostics && !diagError && <p className="mt-4 text-sm text-muted-foreground">Checking configuration…</p>}
          {diagnostics && (
            <div className="mt-4 space-y-3 text-sm">
              <Row label="Database" value={diagnostics.database === "ok" ? "connected" : diagnostics.database} ok={diagnostics.database === "ok"} />
              <Row label="AI provider" value={`${diagnostics.ai.provider} · ${diagnostics.ai.model}`} ok={diagnostics.ai.configured} />
              <Row label="AI mode" value={diagnostics.ai.mode} ok={diagnostics.ai.mode === "llm"} />
              <Row label="Clerk accounts" value={diagnostics.auth.clerk ? "enabled" : "demo mode (no login)"} ok={diagnostics.auth.clerk} />
              <Row label="Admin access" value={diagnostics.auth.adminEmailsConfigured ? "configured" : "not configured"} ok={diagnostics.auth.adminEmailsConfigured} />
              <Row label="Widget API URL" value={diagnostics.widget.apiUrl || "not set"} ok={Boolean(diagnostics.widget.apiUrl)} />
              <div className="grid grid-cols-4 gap-2 pt-2">
                {[["Stores", diagnostics.counts.tenants], ["Products", diagnostics.counts.products], ["Chats", diagnostics.counts.conversations], ["Messages", diagnostics.counts.messages]].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg bg-muted/50 p-3 text-center">
                    <div className="text-lg font-bold">{String(value)}</div>
                    <div className="text-[10px] text-muted-foreground">{label}</div>
                  </div>
                ))}
              </div>
              {diagnostics.ai.mode !== "llm" && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>AI replies are rule-based. Add the API key for the selected provider in Render, then redeploy to enable the LLM.</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="surface p-6">
          <h2 className="font-semibold">Quick actions</h2>
          <p className="mt-1 text-xs text-muted-foreground">Configuration changes must be made in Render environment variables, then redeployed.</p>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">
            <p>1. Set <code className="rounded bg-muted px-1">GROQ_API_KEY</code> for real AI replies.</p>
            <p>2. Set <code className="rounded bg-muted px-1">ADMIN_EMAILS</code> to your login email to keep this page accessible.</p>
            <p>3. Run <code className="rounded bg-muted px-1">bun run db:deploy</code> once after the first database connection.</p>
            <p>4. Import products from the store dashboard, otherwise Mira has nothing to recommend.</p>
          </div>
        </div>
      </div>

      {newKey && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><KeyRound className="h-4 w-4" /> New API key for {newKey.tenant} — shown once</div>
          <div className="mt-3 flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-lg bg-white p-3 font-mono text-xs text-slate-800">{newKey.key}</code>
            <Button size="sm" variant="outline" onClick={() => void navigator.clipboard?.writeText(newKey.key)}><Copy className="h-3.5 w-3.5" /> Copy</Button>
            <Button size="sm" variant="ghost" onClick={() => setNewKey(null)}><Check className="h-3.5 w-3.5" /> Done</Button>
          </div>
        </div>
      )}

      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4">
          <div><h2 className="font-semibold">All stores</h2><p className="text-xs text-muted-foreground">{tenants.length} tenants — completely isolated from each other</p></div>
          <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="w-56 pl-8" placeholder="Search stores" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-5 py-3">Store</th><th className="px-3 py-3">Plan</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Data</th><th className="px-5 py-3">Control</th></tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3">
                    <div className="font-medium">{t.name}</div>
                    <div className="text-[11px] text-muted-foreground">/{t.slug}{t.domain ? ` · ${t.domain}` : ""}</div>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      className="rounded-lg border border-input bg-background px-2 py-1 text-xs"
                      value={t.plan}
                      disabled={busy === t.id}
                      onChange={(e) => void patch(t.id, { plan: e.target.value })}
                    >
                      {["FREE", "STARTER", "GROWTH", "SCALE", "ENTERPRISE"].map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3"><Badge variant={t.status === "ACTIVE" ? "success" : "warning"}>{t.status}</Badge></td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">{t.counts.products} products · {t.counts.conversations} chats</td>
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={busy === t.id} onClick={() => void patch(t.id, { status: t.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })}>
                        {t.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </Button>
                      <Button size="sm" variant="outline" disabled={busy === t.id} onClick={() => void patch(t.id, { regenerateApiKey: true })}>Rotate key</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="px-5 py-12 text-center text-sm text-muted-foreground">No stores match that search.</div>}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/40 pb-2">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("flex items-center gap-1.5 text-right font-medium", ok ? "text-emerald-700" : "text-amber-700")}>
        <span className={cn("h-1.5 w-1.5 rounded-full", ok ? "bg-emerald-500" : "bg-amber-500")} />{value}
      </span>
    </div>
  );
}
