import { Brain, MessageSquare, ShoppingBag, Users } from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { Badge } from "@/components/ui/badge";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);
  const customers = await db.customer.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { conversations: true, orders: true, memories: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        <p className="mt-1 text-sm text-muted-foreground">Returning shoppers and the preferences Mira remembers about them.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface p-5"><div className="text-2xl font-bold">{customers.length}</div><div className="text-xs text-muted-foreground">Known shoppers</div></div>
        <div className="surface p-5"><div className="text-2xl font-bold">{customers.reduce((s: number, c: any) => s + c._count.conversations, 0)}</div><div className="text-xs text-muted-foreground">Sessions</div></div>
        <div className="surface p-5"><div className="text-2xl font-bold">{customers.reduce((s: number, c: any) => s + c._count.memories, 0)}</div><div className="text-xs text-muted-foreground">Stored preferences</div></div>
      </div>

      <div className="surface overflow-hidden">
        <div className="border-b border-border/60 px-5 py-4"><h2 className="font-semibold">People</h2></div>
        <div className="divide-y divide-border/50">
          {customers.map((c: any) => (
            <div key={c.id} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-muted/20">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-violet-100 to-cyan-100 text-sm font-semibold text-violet-700">{(c.name || c.email || "?").slice(0, 1).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{c.name || "Anonymous shopper"}</div>
                <div className="text-xs text-muted-foreground">{c.email || c.externalId || "guest"} · joined {timeAgo(c.createdAt)}</div>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" /> {c._count.conversations}</span>
                <span className="flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" /> {c._count.orders}</span>
                <span className="flex items-center gap-1"><Brain className="h-3.5 w-3.5" /> {c._count.memories}</span>
              </div>
              <Badge variant={c._count.memories > 0 ? "success" : "secondary"} className="text-[10px]">{c._count.memories > 0 ? "has memory" : "new"}</Badge>
            </div>
          ))}
          {customers.length === 0 && (
            <div className="px-5 py-16 text-center">
              <Users className="mx-auto h-8 w-8 text-muted-foreground/50" />
              <p className="mt-3 text-sm text-muted-foreground">No customers yet. Logged-in shoppers and consenting guests will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
