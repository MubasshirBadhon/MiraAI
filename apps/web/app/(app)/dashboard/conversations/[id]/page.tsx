import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bot, User } from "lucide-react";
import { requireTenant } from "@/lib/auth";
import { tenantDb } from "@mira/database";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ConversationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tenant = await requireTenant();
  const db = tenantDb(tenant.id);
  const conversation = await db.conversation.findFirst({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 100 } },
  });
  if (!conversation) notFound();

  const limit = conversation.budget ? Number(conversation.budget) : null;
  const spent = Number(conversation.spent);
  const remaining = limit === null ? null : Math.max(0, limit - spent);
  const style = (conversation.buyingStyle as Record<string, any>) || {};

  return (
    <div className="space-y-6">
      <Link href="/dashboard/conversations" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> All conversations</Link>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-white"><Bot className="h-4 w-4" /></div>
              <div><h1 className="font-semibold">Session {conversation.sessionId.slice(0, 18)}…</h1><p className="text-xs text-muted-foreground">Started {timeAgo(conversation.startedAt)}</p></div>
            </div>
            <Badge variant={conversation.status === "ACTIVE" ? "success" : "secondary"}>{conversation.status.toLowerCase()}</Badge>
          </div>
          <div className="max-h-[620px] space-y-4 overflow-y-auto bg-[#fbfaff] p-5">
            {conversation.messages.map((m: any) => {
              const isUser = m.role === "USER";
              const rec = m.recommendation as Record<string, any> | null;
              return (
                <div key={m.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${isUser ? "rounded-br-md bg-violet-600 text-white" : "rounded-bl-md bg-white shadow-card"}`}>
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] opacity-70">{isUser ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />} {isUser ? "Shopper" : tenant.brandName}</div>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    {rec && (
                      <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-violet-600">Recommended {rec.technique?.replace(/_/g, " ")}</div>
                        <div className="mt-1 font-semibold text-slate-900">{rec.title} · {formatCurrency(Number(rec.price), rec.currency)}</div>
                        {rec.talkTrack && <p className="mt-1 text-xs text-slate-600">{rec.talkTrack}</p>}
                      </div>
                    )}
                    <div className="mt-2 text-[10px] opacity-60">{timeAgo(m.createdAt)}</div>
                  </div>
                </div>
              );
            })}
            {conversation.messages.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">No messages in this session.</p>}
          </div>
        </div>

        <div className="space-y-5">
          <div className="surface p-5">
            <h2 className="font-semibold">Budget</h2>
            {limit === null ? (
              <p className="mt-3 text-sm text-muted-foreground">No budget discovered yet.</p>
            ) : (
              <>
                <div className="mt-4 flex justify-between text-xs"><span className="text-muted-foreground">Remaining</span><span className="font-semibold">{formatCurrency(remaining ?? 0, conversation.currency)}</span></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" style={{ width: `${Math.max(0, ((remaining ?? 0) / limit) * 100)}%` }} /></div>
                <div className="mt-3 flex justify-between text-[11px] text-muted-foreground"><span>{formatCurrency(spent, conversation.currency)} committed</span><span>{formatCurrency(limit, conversation.currency)} limit</span></div>
              </>
            )}
          </div>
          <div className="surface p-5">
            <h2 className="font-semibold">Buying style</h2>
            <div className="mt-4 space-y-3">
              {[
                ["Decisiveness", style.decisiveness], ["Price sensitivity", style.priceSensitivity],
                ["Urgency", style.urgency], ["Brand affinity", style.brandAffinity],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <div className="flex justify-between text-[11px] text-muted-foreground"><span>{label}</span><span>{Number(value ?? 0).toFixed(2)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-violet-500" style={{ width: `${Number(value ?? 0) * 100}%` }} /></div>
                </div>
              ))}
              {Array.isArray(style.interests) && style.interests.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">{style.interests.map((i: string) => <Badge key={i} variant="secondary" className="text-[10px]">{i}</Badge>)}</div>
              )}
            </div>
          </div>
          <div className="surface p-5 text-xs text-muted-foreground">
            <div className="font-semibold text-foreground">Isolation check</div>
            <p className="mt-2 leading-relaxed">This conversation belongs to <strong>{tenant.name}</strong>. Every query was scoped by tenant id — no other store can read it.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
