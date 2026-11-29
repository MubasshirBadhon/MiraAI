import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@mira/database";
import { AdminConsole, type AdminTenant } from "@/components/admin/admin-console";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { members: true, products: true, conversations: true, messages: true, orders: true } },
    },
  });

  const initial: AdminTenant[] = tenants.map((t: any) => ({
    id: t.id,
    slug: t.slug,
    name: t.name,
    domain: t.domain,
    plan: t.plan,
    status: t.status,
    hasApiKey: Boolean(t.apiKeyHash),
    counts: t._count,
  }));

  return (
    <main className="min-h-screen bg-[#faf9fd]">
      <header className="border-b border-border/60 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white">🤖</span>
            <div><div className="text-lg font-bold leading-none">mira</div><div className="text-[10px] text-muted-foreground">platform control</div></div>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700"><ShieldCheck className="h-3.5 w-3.5" /> {admin.email}</span>
            <Link href="/dashboard" className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" /> Dashboard</Link>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-6 p-5 lg:p-7">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Platform admin</h1>
          <p className="mt-1 text-sm text-muted-foreground">Cross-store control and configuration diagnostics. Restricted to ADMIN_EMAILS / ADMIN_USER_IDS.</p>
        </div>
        <AdminConsole initial={initial} />
      </div>
    </main>
  );
}
