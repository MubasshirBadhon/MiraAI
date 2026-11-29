import { Boxes, DollarSign, PackageCheck, Star } from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { ImportPanel } from "@/components/dashboard/import-panel";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);
  const products = await db.product.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  const totalValue = products.reduce((sum: number, p: any) => sum + Number(p.price), 0);
  const rated = products.filter((p: any) => p.rating !== null).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your catalogue — the raw material for every Mira recommendation.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Products", value: products.length, icon: Boxes },
          { label: "Catalogue value", value: formatCurrency(totalValue, tenant.settings && (tenant.settings as any).currency || "USD"), icon: DollarSign },
          { label: "With reviews", value: rated, icon: Star },
        ].map((s) => (
          <div key={s.label} className="surface flex items-center gap-4 p-5">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600"><s.icon className="h-5 w-5" /></div>
            <div><div className="text-2xl font-bold">{s.value}</div><div className="text-xs text-muted-foreground">{s.label}</div></div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <h2 className="font-semibold">Catalogue</h2>
            <Badge variant="secondary">{products.length} items</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-5 py-3">Product</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Rating</th><th className="px-5 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {products.map((p: any) => (
                  <tr key={p.id} className="hover:bg-muted/20">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-muted"><img src={p.imageUrl || undefined} alt="" className="h-full w-full object-cover" /></div>
                        <div className="min-w-0"><div className="truncate font-medium">{p.title}</div><div className="truncate text-[11px] text-muted-foreground">{p.categories.slice(0, 2).join(" · ") || p.sku || "—"}</div></div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-medium">{formatCurrency(Number(p.price), p.currency)}</td>
                    <td className="px-3 py-3 text-muted-foreground">{p.stock === null ? "∞" : p.stock}</td>
                    <td className="px-3 py-3 text-muted-foreground">{p.rating ? `★ ${p.rating}` : "—"}</td>
                    <td className="px-5 py-3"><Badge variant={p.active ? "success" : "warning"} className="gap-1"><PackageCheck className="h-3 w-3" /> {p.active ? "Active" : "Hidden"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {products.length === 0 && <div className="px-5 py-14 text-center text-sm text-muted-foreground">Your catalogue is empty. Use the importer to add products.</div>}
          </div>
        </div>
        <ImportPanel />
      </div>
    </div>
  );
}
