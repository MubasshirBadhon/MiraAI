import Link from "next/link";
import { ArrowUpRight, MessageSquare, Sparkles } from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ConversationsPage() {
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);
  const conversations = await db.conversation.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const recommendations = await db.analyticsEvent.count({ where: { type: "recommendation" } });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Conversations</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every shopper session, with budget and persuasion context.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface p-5"><div className="text-2xl font-bold">{conversations.length}</div><div className="text-xs text-muted-foreground">Total sessions</div></div>
        <div className="surface p-5"><div className="text-2xl font-bold">{recommendations}</div><div className="text-xs text-muted-foreground">Recommendations made</div></div>
        <div className="surface p-5"><div className="text-2xl font-bold">{conversations.filter((c: any) => c.budget !== null).length}</div><div className="text-xs text-muted-foreground">Budgets discovered</div></div>
      </div>

      <div className="surface overflow-hidden">
        <div className="border-b border-border/60 px-5 py-4"><h2 className="font-semibold">Recent sessions</h2></div>
        <div className="divide-y divide-border/50">
          {conversations.map((c: any) => (
            <Link key={c.id} href={`/dashboard/conversations/${c.id}`} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><MessageSquare className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{c.messages[0]?.content || "No messages yet"}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{c.sessionId.slice(0, 14)}…</span><span>·</span><span>{timeAgo(c.lastMessageAt)}</span>
                  <Badge variant={c.budget ? "success" : "secondary"} className="text-[10px]">{c.budget ? formatCurrency(Number(c.budget), c.currency) : "no budget"}</Badge>
                  <Badge variant="outline" className="text-[10px]">{c.consent.toLowerCase()}</Badge>
                </div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div className="flex items-center gap-1"><Sparkles className="h-3 w-3 text-violet-500" /> {c.messages.length} shown</div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
          {conversations.length === 0 && <div className="px-5 py-16 text-center text-sm text-muted-foreground">No conversations yet. Embed Mira on your store to begin.</div>}
        </div>
      </div>
    </div>
  );
}
