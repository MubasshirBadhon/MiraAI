import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { jsonError, jsonOk } from "@/lib/api";
import { prisma } from "@mira/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Admin-only configuration check — reveals presence, never secret values. */
export async function GET() {
  const user = await getCurrentUser();
  if (!isAdmin(user)) return jsonError("Admin access required", 403);

  let database = "ok";
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    database = error instanceof Error ? error.message.slice(0, 200) : "unreachable";
  }

  const [tenants, products, conversations, messages] = await Promise.all([
    prisma.tenant.count(),
    prisma.product.count(),
    prisma.conversation.count(),
    prisma.message.count(),
  ]).catch(() => [0, 0, 0, 0]);

  const provider = process.env.LLM_PROVIDER || "groq";
  const keyForProvider: Record<string, string | undefined> = {
    groq: process.env.GROQ_API_KEY,
    openai: process.env.OPENAI_API_KEY,
    openrouter: process.env.OPENROUTER_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
  };

  return jsonOk({
    database,
    counts: { tenants, products, conversations, messages },
    ai: {
      provider,
      configured: provider === "deterministic" ? true : Boolean(keyForProvider[provider]),
      model:
        provider === "groq"
          ? process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
          : provider === "openai"
            ? process.env.OPENAI_MODEL || "gpt-4o-mini"
            : "see provider docs",
      mode: provider === "deterministic" || !keyForProvider[provider] ? "rule-based fallback" : "llm",
    },
    auth: {
      clerk: Boolean(process.env.CLERK_SECRET_KEY && process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
      adminEmailsConfigured: Boolean(process.env.ADMIN_EMAILS || process.env.ADMIN_USER_IDS),
    },
    widget: {
      appUrl: process.env.NEXT_PUBLIC_APP_URL || "",
      apiUrl: process.env.NEXT_PUBLIC_API_URL || "",
      allowedOrigins: process.env.WIDGET_ALLOWED_ORIGINS || "*",
    },
  });
}
