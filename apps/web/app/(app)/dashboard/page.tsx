import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, Bot, Boxes, CheckCircle2, CircleDollarSign,
  MessageSquare, ShoppingCart, Sparkles, TrendingUp, Users,
} from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { Badge } from "@/components/ui/badge";
import { ChatDemo } from "@/components/chat-demo";
import { cn, formatCurrency, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);

  const [productCount, conversationCount, messageCount, orderCount, conversations, products, recentEvents] =
    await Promise.all([
      db.product.count(),
      db.conversation.count(),
      db.message.count(),
      db.order.count(),
      db.conversation.findMany({
        orderBy: { lastMessageAt: "desc" },
        take: 6,
        include: { messages: { orderBy: { createdAt: "desc" }, take: 1 } },
      }),
      db.product.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      db.analyticsEvent.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    ]);

  const orders = await db.order.findMany({ select: { total: true } });
  const revenue = orders.reduce((sum: number, o: any) => sum + Number(o.total), 0);
  const recommenderEvents = recentEvents.filter((e: any) => e.type === "recommendation").length;

  const provider = process.env.LLM_PROVIDER || "groq";
  const providerKey: Record<string, string | undefined> = {
    groq: process.env.GROQ_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
  };
  const aiReady = provider === "deterministic" || Boolean(providerKey[provider]);

  const stats = [
    { label: "Catalogue products", value: productCount.toLocaleString(), icon: Boxes, hint: "ready to recommend", tone: "from-violet-500 to-fuchsia-500" },
    { label: "Conversations", value: conversationCount.toLocaleString(), icon: MessageSquare, hint: "shoppers assisted", tone: "from-cyan-500 to-blue-500" },
    { label: "Messages", value: messageCount.toLocaleString(), icon: Sparkles, hint: "persuasive turns", tone: "from-amber-500 to-orange-500" },
    { label: "Revenue tracked", value: formatCurrency(revenue, "USD"), icon: CircleDollarSign, hint: "from connected orders", tone: "from-emerald-500 to-teal-500" },
  ];

  const checklist = [
    { label: "Create your workspace", done: true },
    { label: "Import your products", done: productCount > 0, href: "/dashboard/products" },
    { label: "Customize Mira's personality", done: tenant.brandName !== "Mira" || conversationCount > 0, href: "/dashboard/settings" },
    { label: "Connect your store & embed", done: Boolean(tenant.domain) || conversationCount > 0, href: "/dashboard/connect" },
  ];
  const completed = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Good to see you 👋</h1>
          <p className="mt-1 text-sm text-muted-foreground">Here&apos;s what Mira has been up to for {tenant.name}.</p>
        </div>
        <Link href="/dashboard/connect" className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-violet-700">
          Embed Mira <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${aiReady && productCount > 0 ? "border-emerald-200 bg-emerald-50/70" : "border-amber-200 bg-amber-50/70"}`}>
        <div className="flex items-center gap-3">
          <div className={`grid h-9 w-9 place-items-center rounded-xl ${aiReady && productCount > 0 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}><Bot className="h-4 w-4" /></div>
          <div>
            <div className="text-sm font-semibold">{aiReady && productCount > 0 ? "Mira is ready to sell" : "Mira needs setup"}</div>
            <div className="text-xs text-muted-foreground">
              {aiReady ? `AI provider: ${provider} (${provider === "deterministic" ? "rule-based" : "LLM"})` : `AI key missing for ${provider} — replies are rule-based`}
              {" · "}{productCount} products in catalogue
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/connect" className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted">Connect store</Link>
          <Link href="/dashboard/products" className="rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium hover:bg-muted">Import products</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="surface card-hover p-5">
            <div className={cn("grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br text-white", s.tone)}><s.icon className="h-5 w-5" /></div>
            <div className="mt-4 text-2xl font-bold tracking-tight">{s.value}</div>
            <div className="mt-1 text-xs font-medium text-foreground">{s.label}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">{s.hint}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Conversations */}
        <div className="surface xl:col-span-2">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <div>
              <h2 className="font-semibold">Recent conversations</h2>
              <p className="text-xs text-muted-foreground">A window into every shopping session</p>
            </div>
            <Link href="/dashboard/conversations" className="text-xs font-medium text-violet-600 hover:underline">View all</Link>
          </div>
          <div className="divide-y divide-border/50">
            {conversations.length === 0 && (
              <div className="px-5 py-12 text-center text-sm text-muted-foreground">No conversations yet. Embed the widget to get started.</div>
            )}
            {conversations.map((c: any) => {
              const last = c.messages[0];
              return (
                <div key={c.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet-50 text-violet-600"><Bot className="h-4 w-4" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium">{last?.content || "New conversation"}</span>
                      <Badge variant={c.consent === "EXPLICIT" || c.consent === "LOGGED_IN" ? "success" : "secondary"} className="shrink-0 text-[10px]">{c.consent.toLowerCase()}</Badge>
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">
                      Session {c.sessionId.slice(0, 10)}… · budget {c.budget ? formatCurrency(Number(c.budget), c.currency) : "not set"} · {timeAgo(c.lastMessageAt)}
                    </div>
                  </div>
                  <Link href={`/dashboard/conversations/${c.id}`} className="text-violet-600 hover:underline"><ArrowUpRight className="h-4 w-4" /></Link>
                </div>
              );
            })}
          </div>
        </div>

        {/* Preview + checklist */}
        <div className="space-y-6">
          <div className="surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <div><h2 className="font-semibold">Live preview</h2><p className="text-xs text-muted-foreground">How Mira looks on your store</p></div>
              <Badge variant="success">Online</Badge>
            </div>
            <div className="grid place-items-center bg-gradient-to-br from-violet-100 via-white to-cyan-100 p-6">
              <ChatDemo compact />
            </div>
          </div>

          <div className="surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Setup guide</h2>
              <span className="text-xs font-medium text-violet-600">{completed}/{checklist.length}</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all" style={{ width: `${(completed / checklist.length) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-2.5">
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2.5 text-sm">
                  {item.done ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <div className="h-4 w-4 rounded-full border-2 border-border" />}
                  {item.href ? <Link href={item.href} className={cn(item.done ? "text-muted-foreground line-through" : "text-foreground hover:text-violet-600")}>{item.label}</Link> : <span className={cn(item.done && "text-muted-foreground line-through")}>{item.label}</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Product snapshot + activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <h2 className="font-semibold">Your best-sellers</h2>
            <Link href="/dashboard/products" className="text-xs font-medium text-violet-600 hover:underline">Manage</Link>
          </div>
          <div className="divide-y divide-border/50">
            {products.map((p: any) => (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-muted"><img src={p.imageUrl || undefined} alt="" className="h-full w-full object-cover" /></div>
                <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{p.title}</div><div className="text-[11px] text-muted-foreground">{p.categories.slice(0, 2).join(" · ") || "Uncategorized"}</div></div>
                <span className="text-sm font-semibold">{formatCurrency(Number(p.price), p.currency)}</span>
              </div>
            ))}
            {products.length === 0 && <div className="px-5 py-10 text-center text-sm text-muted-foreground">Import products to see them here.</div>}
          </div>
        </div>
        <div className="surface">
          <div className="border-b border-border/60 px-5 py-4"><h2 className="font-semibold">Activity feed</h2><p className="text-xs text-muted-foreground">{recommenderEvents} recommendations in this sample</p></div>
          <div className="divide-y divide-border/50">
            {recentEvents.map((event: any) => (
              <div key={event.id} className="flex items-center gap-3 px-5 py-3 text-sm">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-600">
                  {event.type === "recommendation" ? <TrendingUp className="h-4 w-4" /> : event.type === "add_to_cart" ? <ShoppingCart className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                </div>
                <div className="min-w-0 flex-1"><span className="font-medium">{event.type.replace(/_/g, " ")}</span><span className="ml-2 text-xs text-muted-foreground">{timeAgo(event.createdAt)}</span></div>
                <Badge variant="outline" className="text-[10px]">tenant scoped</Badge>
              </div>
            ))}
            {recentEvents.length === 0 && <div className="px-5 py-10 text-center text-sm text-muted-foreground">Activity will appear as shoppers chat.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
