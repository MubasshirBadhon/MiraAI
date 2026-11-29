import { redirect } from "next/navigation";
import { prisma } from "@mira/database/client";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

/**
 * Clerk-backed identity with a local development fallback. When no Clerk keys
 * are configured, `getCurrentTenant()` returns the seeded demo store so the
 * whole product is explorable without third-party setup.
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  if (process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    try {
      const { currentUser } = await import("@clerk/nextjs/server");
      const user = await currentUser();
      if (!user) return null;
      return {
        id: user.id,
        email: user.emailAddresses[0]?.emailAddress ?? "",
        name: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || "Store owner",
      };
    } catch (error) {
      console.error("[mira/auth] Clerk lookup failed", error);
      return null;
    }
  }
  return { id: "dev_owner", email: "owner@mira.dev", name: "Demo Owner" };
}

export async function getCurrentTenant() {
  const user = await getCurrentUser();
  if (!user) return null;

  const membership = await prisma.tenantMember.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    include: { tenant: true },
  });
  if (membership) return membership.tenant;

  if (!process.env.CLERK_SECRET_KEY) {
    return prisma.tenant.findFirst({ where: { slug: "demo" } });
  }
  return null;
}

export async function requireTenant() {
  const tenant = await getCurrentTenant();
  if (!tenant) {
    // A signed-in user without a workspace must finish onboarding, not be
    // bounced back to the sign-in page (which would loop forever).
    const user = await getCurrentUser();
    redirect(user ? "/onboarding" : "/sign-in");
  }
  return tenant;
}

export async function requireMembership(tenantId: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  if (!process.env.CLERK_SECRET_KEY && user.id === "dev_owner") return { role: "OWNER" as const };
  return prisma.tenantMember.findUnique({
    where: { tenantId_userId: { tenantId, userId: user.id } },
    select: { role: true },
  });
}
