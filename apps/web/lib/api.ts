import { NextResponse, type NextRequest } from "next/server";

/** Restrict cross-origin widget calls to the merchant's allowed origins. */
export function corsHeaders(request: NextRequest): Record<string, string> {
  const allowed = (process.env.WIDGET_ALLOWED_ORIGINS || "*")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const origin = request.headers.get("origin") || "";
  const allow = allowed.includes("*") ? (origin || "*") : allowed.includes(origin) ? origin : "null";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Credentials": "true",
    "Vary": "Origin",
  };
}

export function jsonOk<T>(data: T, request?: NextRequest, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: request ? corsHeaders(request) : undefined,
  });
}

export function jsonError(message: string, status = 400, request?: NextRequest, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { error: message, ...extra },
    { status, headers: request ? corsHeaders(request) : undefined },
  );
}

export async function readJson<T = Record<string, any>>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function widgetPreflight(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

/** Tiny in-memory rate limiter suitable for a single instance; swap for Redis in multi-region. */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  current.count += 1;
  if (current.count > limit) return { ok: false, remaining: 0 };
  return { ok: true, remaining: limit - current.count };
}
