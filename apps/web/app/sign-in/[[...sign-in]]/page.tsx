import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { SignIn } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-border bg-white p-8 text-center shadow-card">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-600 text-2xl text-white">🤖</div>
          <h1 className="mt-5 text-2xl font-bold">Mira demo mode</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Clerk isn&apos;t configured, so authentication is disabled. The seeded demo workspace is available directly — no login needed. Add Clerk keys to <code className="rounded bg-muted px-1">.env</code> to enable real accounts.
          </p>
          <Button asChild className="mt-6 w-full"><Link href="/dashboard">Open demo dashboard →</Link></Button>
          <Link href="/" className="mt-5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" /> Back to home</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-6">
      <div>
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold"><span className="text-2xl">🤖</span> mira</Link>
          <p className="mt-2 flex items-center justify-center gap-1 text-xs text-muted-foreground"><Sparkles className="h-3 w-3" /> Welcome back</p>
        </div>
        <SignIn />
      </div>
    </main>
  );
}
