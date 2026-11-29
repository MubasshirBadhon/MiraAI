import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { Bell, ExternalLink } from "lucide-react";
import { getCurrentUser, requireTenant } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { Sidebar, MobileNav } from "@/components/dashboard/sidebar";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [tenant, user] = await Promise.all([requireTenant(), getCurrentUser()]);
  const admin = isAdmin(user);
  return (
    <div className="flex min-h-screen bg-[#faf9fd]">
      <Sidebar storeName={tenant.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav storeName={tenant.name} />
        <header className="hidden h-16 items-center justify-between border-b border-border/60 bg-white px-7 lg:flex">
          <div className="text-sm text-muted-foreground">
            Dashboard <span className="mx-2">/</span> <span className="font-medium text-foreground">{tenant.name}</span>
          </div>
          <div className="flex items-center gap-3">
            {admin && <Link href="/admin" className="flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100">Platform admin</Link>}
            <button className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted"><Bell className="h-4 w-4" /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-500" /></button>
            <Link href={tenant.domain ? `https://${tenant.domain}` : "/"} target="_blank" className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">
              View store <ExternalLink className="h-3 w-3" />
            </Link>
            {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
              <UserButton afterSignOutUrl="/" />
            ) : (
              <div className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-xs font-semibold text-white" title="Demo mode — no Clerk keys configured">SO</div>
            )}
          </div>
        </header>
        <main className="flex-1 p-5 lg:p-7">{children}</main>
      </div>
    </div>
  );
}
