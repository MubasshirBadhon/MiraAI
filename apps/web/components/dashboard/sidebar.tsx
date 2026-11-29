"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bot, Boxes, ChevronLeft, LayoutDashboard, MessageSquare, Plug, Settings, Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/products", label: "Products", icon: Boxes },
  { href: "/dashboard/conversations", label: "Conversations", icon: MessageSquare },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/connect", label: "Connect store", icon: Plug },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Sidebar({ storeName }: { storeName: string }) {
  const pathname = usePathname();
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-border/70 bg-white lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-border/60 px-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white">🤖</span>
        <span className="text-lg font-bold tracking-tight">mira</span>
      </div>
      <div className="px-4 py-4">
        <div className="rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Workspace</div>
          <div className="truncate text-sm font-semibold">{storeName}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {links.map((link) => {
          const active = pathname === link.href || (link.href !== "/dashboard" && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-violet-50 text-violet-700" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <link.icon className="h-4 w-4" /> {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border/60 p-4">
        <div className="rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 p-4 text-white">
          <Bot className="h-5 w-5 text-violet-200" />
          <div className="mt-2 text-xs font-semibold">Mira is online</div>
          <div className="mt-1 text-[11px] text-violet-100">Your AI companion is ready to sell.</div>
        </div>
        <Link href="/" className="mt-3 flex items-center gap-1.5 px-1 text-xs text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-3.5 w-3.5" /> Back to site
        </Link>
      </div>
    </aside>
  );
}

export function MobileNav({ storeName }: { storeName: string }) {
  const pathname = usePathname();
  return (
    <div className="border-b border-border/60 bg-white lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-2 font-bold"><span className="text-lg">🤖</span> mira</div>
        <span className="text-xs text-muted-foreground">{storeName}</span>
      </div>
      <div className="flex gap-1 overflow-x-auto px-3 pb-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium",
              pathname === link.href ? "bg-violet-100 text-violet-700" : "text-muted-foreground",
            )}
          >{link.label}</Link>
        ))}
      </div>
    </div>
  );
}
