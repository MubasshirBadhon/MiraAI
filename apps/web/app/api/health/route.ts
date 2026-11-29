import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "mira-web",
    provider: process.env.LLM_PROVIDER || "groq",
    time: new Date().toISOString(),
  });
}
