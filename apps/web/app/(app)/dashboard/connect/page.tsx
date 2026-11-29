import Link from "next/link";
import { Download, PlugZap, Puzzle, ShieldCheck, Store } from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { ConnectForm } from "@/components/dashboard/connect-form";
import { EmbedSnippet } from "@/components/dashboard/embed-snippet";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ConnectPage() {
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);
  const connections = await db.storeConnection.findMany({ orderBy: { createdAt: "desc" } });
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Connect your store</h1>
        <p className="mt-1 text-sm text-muted-foreground">Get Mira live on any website in about four minutes.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface p-6">
          <div className="flex items-center gap-2"><Store className="h-5 w-5 text-violet-600" /><h2 className="font-semibold">WooCommerce connection</h2></div>
          <p className="mt-1 text-xs text-muted-foreground">Create a REST API key in WooCommerce → Settings → Advanced → REST API, then paste it here. Read/write access is not required for recommendations.</p>
          <div className="mt-5"><ConnectForm /></div>
          {connections.length > 0 && (
            <div className="mt-6 space-y-2 border-t border-border/50 pt-5">
              {connections.map((c: any) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5 text-xs">
                  <div><span className="font-medium uppercase">{c.platform}</span> <span className="text-muted-foreground">{c.apiBaseUrl}</span></div>
                  <div className="flex items-center gap-2"><Badge variant={c.status === "CONNECTED" ? "success" : "warning"}>{c.status.toLowerCase()}</Badge>{c.lastSyncedAt && <span className="text-muted-foreground">{timeAgo(c.lastSyncedAt)}</span>}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="surface p-6">
            <div className="flex items-center gap-2"><PlugZap className="h-5 w-5 text-violet-600" /><h2 className="font-semibold">One-line embed</h2></div>
            <p className="mt-1 text-xs text-muted-foreground">Paste this before <code>&lt;/body&gt;</code> on any page of your store.</p>
            <div className="mt-4"><EmbedSnippet tenantId={tenant.id} apiUrl={apiUrl} /></div>
            <p className="mt-3 text-[11px] text-muted-foreground">The widget uses a Shadow DOM, so your theme&apos;s CSS cannot affect it. It also auto-minimizes after each reply so shoppers can keep browsing.</p>
          </div>

          <div className="surface p-6">
            <div className="flex items-center gap-2"><Puzzle className="h-5 w-5 text-violet-600" /><h2 className="font-semibold">WordPress plugin</h2></div>
            <p className="mt-1 text-xs text-muted-foreground">Prefer no code? Install the plugin, add your tenant ID in Settings → Mira, and it handles embedding, cart events and product sync for you.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href="/downloads/mira-wordpress-plugin.zip" download className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700"><Download className="h-3.5 w-3.5" /> Download plugin (.zip)</a>
              <Link href="/downloads" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted"><Puzzle className="h-3.5 w-3.5" /> All platforms</Link>
              <a href="/DEPLOYMENT.md" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-muted"><ShieldCheck className="h-3.5 w-3.5" /> Setup guide</a>
            </div>
          </div>
        </div>
      </div>

      <div className="surface p-6">
        <h2 className="font-semibold">How the connection works</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["1. Sync catalogue", "Mira pulls published products, prices, images, ratings and stock levels from WooCommerce — or from a CSV/JSON import."],
            ["2. Shopper chats", "The widget sends tenant-scoped messages to the API. No other store's products can appear."],
            ["3. Cart & checkout", "Mira adds the chosen product to a server-side cart and returns the checkout URL from your store."],
          ].map(([title, text]) => (
            <div key={title} className="rounded-xl border border-border/70 bg-muted/30 p-4">
              <div className="text-sm font-semibold">{title}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
