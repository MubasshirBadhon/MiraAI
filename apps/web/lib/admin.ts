import { redirect } from "next/navigation";
import { getCurrentUser, type AuthUser } from "./auth";

const list = (value?: string) =>
  (value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

/** Platform operators are declared with ADMIN_EMAILS / ADMIN_USER_IDS (env). */
export function isAdmin(user?: AuthUser | null): boolean {
  if (!user) return false;
  return (
    list(process.env.ADMIN_EMAILS).includes(user.email.toLowerCase()) ||
    list(process.env.ADMIN_USER_IDS).includes(user.id.toLowerCase())
  );
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!isAdmin(user)) redirect("/dashboard");
  return user!;
}
