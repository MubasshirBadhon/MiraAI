import Link from "next/link";
import { CheckCircle2, PlugZap, Sparkles, Wallet } from "lucide-react";
import { OnboardingForm } from "@/components/onboarding-form";

export default function OnboardingPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-6">
      <div className="grid w-full max-w-4xl gap-10 lg:grid-cols-2">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold"><span className="text-2xl">🤖</span> mira</Link>
          <h1 className="mt-8 text-4xl font-bold tracking-tight">Let&apos;s set up your<br /><span className="gradient-text">new sales agent.</span></h1>
          <p className="mt-4 text-muted-foreground">A few details and Mira will be ready to meet your shoppers.</p>
          <div className="mt-8 space-y-4">
            {[
              { icon: Sparkles, title: "Personality that fits", text: "Name, avatar, colours and voice — all configurable later." },
              { icon: Wallet, title: "Budget-aware selling", text: "Mira always recommends the best product inside the shopper's limit." },
              { icon: PlugZap, title: "One-line install", text: "Embed on any website; WordPress plugin available too." },
            ].map((item) => (
              <div key={item.title} className="flex gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-violet-100 text-violet-600"><item.icon className="h-4 w-4" /></div>
                <div><div className="text-sm font-semibold">{item.title}</div><div className="text-xs text-muted-foreground">{item.text}</div></div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> No credit card required</div>
        </div>
        <div className="rounded-3xl border border-border bg-white p-8 shadow-glow">
          <OnboardingForm />
        </div>
      </div>
    </main>
  );
}
