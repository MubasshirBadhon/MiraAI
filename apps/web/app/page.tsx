import Link from "next/link";
import {
  ArrowRight, Bot, Brain, Check, ChevronRight, Clock, Globe2, HeartHandshake,
  MessageSquareText, PlugZap, ShieldCheck, Sparkles, Star, Target, TrendingUp,
  Wallet, Zap,
} from "lucide-react";
import { ChatDemo } from "@/components/chat-demo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const features = [
  {
    icon: Brain,
    title: "A persuasion engine, not a chatbot",
    text: "Mira blends scarcity, social proof, future pacing and loss aversion into a natural conversation — one technique at a time, never a desperate sales pitch.",
    accent: "from-violet-500 to-fuchsia-500",
  },
  {
    icon: Target,
    title: "One product. The right product.",
    text: "No endless grids. Mira recommends a single item — the highest-priced one that still fits the shopper's budget — then walks them to checkout.",
    accent: "from-fuchsia-500 to-rose-500",
  },
  {
    icon: Wallet,
    title: "A budget bar shoppers trust",
    text: "A live spending bar makes the limit visible and keeps every recommendation inside it. Higher confidence, higher order value, fewer abandoned carts.",
    accent: "from-cyan-500 to-blue-500",
  },
  {
    icon: HeartHandshake,
    title: "Memory that feels like magic",
    text: "Preferences, buying style and intent persist across sessions for logged-in shoppers — with explicit guest consent everywhere else.",
    accent: "from-amber-500 to-orange-500",
  },
  {
    icon: PlugZap,
    title: "One line. Any store.",
    text: "WordPress, WooCommerce, Next.js, custom PHP or Python. A Shadow DOM widget that never breaks your theme and works everywhere.",
    accent: "from-emerald-500 to-teal-500",
  },
  {
    icon: ShieldCheck,
    title: "Built for serious merchants",
    text: "Every store is fully isolated. Your products, conversations and customer data can never leak into another tenant — enforced at the query layer.",
    accent: "from-indigo-500 to-violet-500",
  },
];

const steps = [
  { n: "01", title: "Create your workspace", text: "Name your store, pick Mira's personality, colours and avatar. No code required." },
  { n: "02", title: "Connect your catalogue", text: "WooCommerce API, a CSV upload, or a JSON feed. Products sync in seconds." },
  { n: "03", title: "Paste one line of code", text: "Drop the embed on your store. Mira appears as a floating robot in the corner." },
  { n: "04", title: "Watch conversion climb", text: "Track conversations, recommendations and carts from your dashboard in real time." },
];

const techniques = [
  { name: "Social proof", detail: "Real ratings and review counts, never fabricated." },
  { name: "Scarcity", detail: "Only when actual stock data supports it." },
  { name: "Future pacing", detail: "One vivid moment after the purchase." },
  { name: "Loss aversion", detail: "What they'd miss — grounded in real facts." },
];

export default function Home() {
  return (
    <main className="overflow-hidden">
      {/* NAV */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white shadow-glow">🤖</span>
            <span className="text-xl">mira</span>
          </Link>
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#how" className="hover:text-foreground">How it works</a>
            <a href="#psychology" className="hover:text-foreground">The engine</a>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link href="/sign-in">Sign in</Link></Button>
            <Button asChild size="sm" className="rounded-lg"><Link href="/sign-up">Start free <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="grid-glow relative border-b border-border/50">
        <div className="container grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
          <div className="animate-fade-up">
            <Badge variant="outline" className="mb-6 gap-1.5 border-violet-200 bg-violet-50 px-3 py-1 text-violet-700">
              <Sparkles className="h-3.5 w-3.5" /> The first AI sales agent with a memory
            </Badge>
            <h1 className="text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Your best salesperson<br />never <span className="gradient-text">sleeps.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Mira is a floating shopping companion that uses human-level persuasion, memory and perfect timing to turn browsers into buyers — one recommendation at a time.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/sign-up">Start free — no card <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="#how">See how it works <ChevronRight className="h-4 w-4" /></Link></Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> One-line embed</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> Groq-powered, replaceable</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> Cancel anytime</span>
            </div>
          </div>
          <div className="relative flex justify-center lg:justify-end animate-fade-up" style={{ animationDelay: "120ms" }}>
            <div className="absolute -inset-10 rounded-full bg-violet-300/20 blur-3xl" />
            <div className="relative"><ChatDemo /></div>
            <div className="absolute -left-4 top-10 hidden rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-lg sm:block">
              <span className="font-semibold text-emerald-600">+18% AOV</span> <span className="text-muted-foreground">last 30 days</span>
            </div>
          </div>
        </div>
      </section>

      {/* LOGO STRIP */}
      <section className="border-b border-border/50 py-8">
        <div className="container flex flex-wrap items-center justify-center gap-x-12 gap-y-4 text-sm font-semibold text-muted-foreground/60">
          <span>WORDPRESS</span><span>WOOCOMMERCE</span><span>NEXT.JS</span><span>SHOPIFY</span><span>CUSTOM PHP</span><span>PYTHON</span>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="container py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">Why Mira</Badge>
          <h2 className="text-4xl font-bold tracking-tight">Not another chatbot.<br /><span className="gradient-text">A revenue teammate.</span></h2>
          <p className="mt-4 text-muted-foreground">Every interaction is engineered around one outcome: the shopper confidently buying the right thing — today.</p>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="surface card-hover group p-6">
              <div className={`mb-5 grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${f.accent} text-white shadow-sm`}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PSYCHOLOGY */}
      <section id="psychology" className="border-y border-border/50 bg-slate-950 py-24 text-white">
        <div className="container grid items-center gap-14 lg:grid-cols-2">
          <div>
            <Badge className="mb-5 border-white/10 bg-white/10 text-violet-200">The psychological sales engine</Badge>
            <h2 className="text-4xl font-bold tracking-tight">Persuasion with<br />a conscience.</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-slate-400">
              Mira uses the same principles a brilliant salesperson uses — but grounds every claim in your real catalogue. No fake countdowns. No invented reviews. Just timing, relevance and one clear next step.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {techniques.map((t) => (
                <div key={t.name} className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <div className="text-sm font-semibold text-violet-200">{t.name}</div>
                  <div className="mt-1 text-xs leading-relaxed text-slate-400">{t.detail}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative flex justify-center">
            <div className="absolute inset-0 rounded-full bg-violet-600/20 blur-3xl" />
            <ChatDemo compact className="relative max-w-[340px]" />
          </div>
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="container py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">Get live in minutes</Badge>
          <h2 className="text-4xl font-bold tracking-tight">From signup to selling<br />in four steps.</h2>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="relative rounded-2xl border border-border/70 bg-card p-6 shadow-card">
              <div className="text-4xl font-bold text-violet-100">{s.n}</div>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 rounded-2xl border border-violet-200 bg-violet-50/60 p-6 text-center">
          <code className="text-xs text-violet-900 sm:text-sm">&lt;script async src="https://api.mira.app/mira-widget.js" data-tenant="YOUR_ID"&gt;&lt;/script&gt;</code>
          <p className="mt-3 text-xs text-muted-foreground">That&apos;s the whole integration. The widget lives in a Shadow DOM, so your theme stays untouched.</p>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-border/50 bg-gradient-to-br from-violet-50 via-white to-cyan-50 py-20">
        <div className="container grid gap-8 text-center sm:grid-cols-3">
          {[
            { icon: TrendingUp, value: "+18%", label: "Average order value" },
            { icon: MessageSquareText, value: "24/7", label: "Persuasive presence" },
            { icon: Clock, value: "4 min", label: "Average setup time" },
          ].map((s) => (
            <div key={s.label}>
              <s.icon className="mx-auto h-7 w-7 text-violet-600" />
              <div className="mt-4 text-4xl font-bold tracking-tight">{s.value}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container py-24">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 px-8 py-16 text-center text-white shadow-glow">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative">
            <Bot className="mx-auto h-10 w-10 text-violet-200" />
            <h2 className="mt-5 text-4xl font-bold tracking-tight">Your store deserves better than a chat bubble.</h2>
            <p className="mx-auto mt-4 max-w-xl text-violet-100">Start free, connect your catalogue, and meet your new best salesperson.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="bg-white text-violet-700 hover:bg-violet-50"><Link href="/sign-up">Create your workspace <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20"><Link href="/pricing">View pricing</Link></Button>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border/60 py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-foreground"><span className="text-lg">🤖</span> mira</div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/dashboard" className="hover:text-foreground">Dashboard</Link>
            <a href="https://github.com" className="hover:text-foreground">Docs</a>
            <span className="flex items-center gap-1"><Globe2 className="h-4 w-4" /> Built for every store</span>
          </div>
          <div className="flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> Made with persuasion & care</div>
        </div>
      </footer>
    </main>
  );
}
