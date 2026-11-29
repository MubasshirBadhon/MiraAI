import Link from "next/link";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const plans = [
  {
    name: "Starter",
    price: "$0",
    cadence: "/ forever",
    blurb: "For stores finding their feet.",
    features: ["250 AI messages / month", "1 store workspace", "Core persuasion engine", "CSV & JSON import", "Community support"],
    cta: "Start free",
    featured: false,
  },
  {
    name: "Growth",
    price: "$49",
    cadence: "/ month",
    blurb: "For stores ready to scale conversion.",
    features: ["10,000 AI messages / month", "Long-term customer memory", "WooCommerce live sync", "All 8 persuasion techniques", "Advanced analytics", "Email support"],
    cta: "Start 14-day trial",
    featured: true,
  },
  {
    name: "Scale",
    price: "$149",
    cadence: "/ month",
    blurb: "For multi-store teams and agencies.",
    features: ["Unlimited AI messages", "Up to 10 store workspaces", "Custom LLM provider", "White-label widget", "Priority support", "Dedicated onboarding"],
    cta: "Talk to us",
    featured: false,
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border/60">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg">🤖</span> mira</Link>
          <Button asChild size="sm" variant="outline"><Link href="/sign-in">Sign in</Link></Button>
        </div>
      </header>

      <section className="container py-20 text-center">
        <Badge className="mb-5 border-violet-200 bg-violet-50 text-violet-700"><Sparkles className="mr-1 h-3.5 w-3.5" /> Simple pricing</Badge>
        <h1 className="text-5xl font-bold tracking-tight">Pay for performance,<br /><span className="gradient-text">not complexity.</span></h1>
        <p className="mx-auto mt-5 max-w-xl text-muted-foreground">Start free. Upgrade when Mira starts paying for itself. Every plan includes the full persuasion engine.</p>

        <div className="mx-auto mt-14 grid max-w-6xl gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.name} className={`relative rounded-3xl border p-8 text-left shadow-card ${plan.featured ? "border-violet-400 bg-gradient-to-b from-violet-50/70 to-white shadow-glow" : "border-border/70 bg-card"}`}>
              {plan.featured && <div className="absolute -top-3 left-8 rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white">Most popular</div>}
              <div className="text-lg font-semibold">{plan.name}</div>
              <p className="mt-1 text-sm text-muted-foreground">{plan.blurb}</p>
              <div className="mt-6 flex items-end gap-1">
                <span className="text-5xl font-bold tracking-tight">{plan.price}</span>
                <span className="pb-1 text-sm text-muted-foreground">{plan.cadence}</span>
              </div>
              <Button asChild className="mt-7 w-full" variant={plan.featured ? "default" : "outline"}>
                <Link href="/sign-up">{plan.cta} <ArrowRight className="h-4 w-4" /></Link>
              </Button>
              <ul className="mt-7 space-y-3 text-left text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" /> <span className="text-muted-foreground">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 text-xs text-muted-foreground">All plans include SSL, tenant isolation, and a one-line embed. No long-term contracts.</p>
      </section>
    </main>
  );
}
