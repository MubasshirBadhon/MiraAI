import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SignUp } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

export default function SignUpPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-6">
        <div className="w-full max-w-md rounded-3xl border border-border bg-white p-8 text-center shadow-card">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-600 text-2xl text-white">🤖</div>
          <h1 className="mt-5 text-2xl font-bold">Mira demo mode</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Clerk keys aren&apos;t configured, so there is no login screen. You can still create a real store workspace — it will be owned by the local demo user and saved in your database.
          </p>
          <Button asChild className="mt-6 w-full"><Link href="/onboarding">Create your workspace →</Link></Button>
          <div className="mt-4 flex flex-col items-center gap-2">
            <Link href="/dashboard" className="text-xs text-muted-foreground hover:text-foreground">Just explore the seeded demo dashboard</Link>
            <Link href="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3 w-3" /> Back to home</Link>
          </div>
        </div>
      </main>
    );
  }
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-6">
      <div>
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold"><span className="text-2xl">🤖</span> mira</Link>
          <p className="mt-2 text-xs text-muted-foreground">Create your store workspace</p>
        </div>
        <SignUp />
      </div>
    </main>
  );
}
