import Link from "next/link";
import {
  ArrowRight, Bot, Brain, Check, ChevronDown, Code2, FileDown, Globe2,
  MessageSquareText, Mic, MousePointer2, PackageSearch, PlugZap, ShieldCheck,
  ShoppingCart, Smartphone, Sparkles, Store, Wallet,
} from "lucide-react";
import { ChatDemo } from "@/components/chat-demo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const problems = [
  { icon: PackageSearch, title: "Everything, everywhere, all at once", text: "A product grid with 200 items forces shoppers to compare, scroll and decide alone. Most leave." },
  { icon: MousePointer2, title: "No guidance at the moment of doubt", text: "The moment someone thinks 'is this right for me?' is exactly when a store goes silent." },
  { icon: Smartphone, title: "Mobile makes it worse", text: "On a phone, a chat panel covers the catalogue — so shoppers close it and never come back." },
];

const answers = [
  { icon: Brain, title: "One decision, made simple", text: "Mira suggests exactly one product — the highest-priced one that still fits the shopper's budget." },
  { icon: Wallet, title: "A budget they can feel", text: "A credit-card-style bar shows what's left. Every suggestion respects it. Trust goes up, hesitation goes down." },
  { icon: MousePointer2, title: "Out of the way, back in a tap", text: "After each reply the chat minimizes so the store is visible again. One tap brings Mira straight back." },
];

const steps = [
  { n: "01", title: "Create your workspace", text: "Sign in, name your store, choose Mira's name, colour, avatar and personality.", href: "/sign-up" },
  { n: "02", title: "Bring your catalogue", text: "Connect WooCommerce, paste a CSV/JSON file, or use the REST endpoint from your custom store.", href: "/dashboard/products" },
  { n: "03", title: "Paste one script tag", text: "Use the WordPress plugin or drop one line into Next.js, PHP or Python. No theme changes.", href: "/downloads" },
  { n: "04", title: "Let Mira sell", text: "She greets, qualifies, recommends one item, adds it to cart and sends the shopper to checkout.", href: "/docs" },
];

const platforms = [
  { name: "WordPress + WooCommerce", icon: Store, text: "Install the plugin, enter your tenant ID, and Mira reads products and reports carts automatically.", file: "/downloads/mira-wordpress-plugin.zip", label: "Download plugin (.zip)" },
  { name: "Next.js", icon: Code2, text: "A typed App Router component loads the widget once and passes your logged-in customer ID.", file: "/downloads/examples/nextjs/MiraWidget.tsx", label: "Get the component" },
  { name: "PHP", icon: Globe2, text: "Framework-agnostic helper that prints a safe embed snippet with your settings.", file: "/downloads/examples/php/mira-widget.php", label: "Get the helper" },
  { name: "Python", icon: Bot, text: "Standard-library snippet builder plus a Flask example for Jinja templates.", file: "/downloads/examples/python/mira_widget.py", label: "Get the helper" },
];

const faqs = [
  { q: "Does Mira replace my product pages?", a: "No. Mira is a guide, not a walled garden. Every recommendation is a card that opens your real product page. The chat minimizes after each reply so shoppers keep browsing your store." },
  { q: "Will Mira recommend products I don't have?", a: "Never. Products come from your catalogue — WooCommerce API, CSV, JSON or your own endpoint. The engine only chooses from active products and never invents prices, reviews or stock." },
  { q: "What happens with multiple items?", a: "Mira remembers what has already been shown, then moves to the next-highest item still inside the shopper's budget. Items are added to a server-side cart and checkout is one click away." },
  { q: "Is customer data shared between stores?", a: "No. Every store is a separate tenant. A query extension injects the tenant ID into every database operation, so one store's products, chats and memory can never appear in another store." },
  { q: "Can shoppers talk instead of type?", a: "Voice input is available as an opt-in setting and runs entirely in the shopper's browser — no audio is uploaded and no extra API key is needed. Text and photo messages work everywhere." },
  { q: "What if I don't have an AI key yet?", a: "Mira falls back to a built-in rule-based engine, so you can test the whole flow before adding a Groq key. When you add the key and redeploy, replies switch to the LLM automatically." },
];

export default function Home() {
  return (
    <main className="overflow-hidden bg-white">
      {/* NAV */}
      <header className="sticky top-0 z-50 border-b border-border/60 bg-white/90 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white shadow-glow">🤖</span>
            <span className="text-xl">mira</span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-muted-foreground lg:flex">
            <a href="#problem" className="hover:text-foreground">The problem</a>
            <a href="#product" className="hover:text-foreground">How it works</a>
            <a href="#platforms" className="hover:text-foreground">Platforms</a>
            <Link href="/docs" className="hover:text-foreground">Docs</Link>
            <Link href="/downloads" className="hover:text-foreground">Downloads</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link href="/sign-in">Sign in</Link></Button>
            <Button asChild size="sm"><Link href="/sign-up">Get Mira free <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="grid-glow relative border-b border-border/50">
        <div className="container grid items-center gap-14 py-20 lg:grid-cols-[1.05fr_.95fr] lg:py-28">
          <div className="animate-fade-up">
            <Badge variant="outline" className="mb-6 gap-1.5 border-violet-200 bg-violet-50 px-3 py-1 text-violet-700">
              <Sparkles className="h-3.5 w-3.5" /> A sales agent that lives on your store
            </Badge>
            <h1 className="text-balance text-5xl font-bold leading-[1.03] tracking-tight sm:text-6xl lg:text-[4.1rem]">
              Your store shows everything.<br />
              <span className="gradient-text">Mira shows the one thing</span><br />they&apos;ll actually buy.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              A floating AI shopping companion that learns what each customer wants, stays inside their budget, recommends one product at a time, then quietly gets out of the way so your store can do its job.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link href="/sign-up">Create your workspace <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link href="#product">See how it sells <ChevronDown className="h-4 w-4" /></Link></Button>
            </div>
            <p className="mt-5 text-xs text-muted-foreground">No card needed · WordPress, Next.js, PHP &amp; Python · Live in minutes</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/60 pt-6 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> One product, never a list</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> Budget bar shoppers trust</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-500" /> Cart + checkout built in</span>
            </div>
          </div>
          <div className="relative flex justify-center lg:justify-end animate-fade-up" style={{ animationDelay: "120ms" }}>
            <div className="absolute -inset-12 rounded-full bg-violet-300/25 blur-3xl" />
            <div className="relative"><ChatDemo /></div>
            <div className="absolute -left-6 top-12 hidden rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-lg sm:block">
              <span className="font-semibold text-violet-700">Auto-minimizes</span> <span className="text-muted-foreground">so the store stays visible</span>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORMS STRIP */}
      <section className="border-b border-border/50 py-8">
        <div className="container flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
          <span>WordPress</span><span>WooCommerce</span><span>Next.js</span><span>PHP</span><span>Python</span><span>Custom stores</span>
        </div>
      </section>

      {/* PROBLEM / SOLUTION */}
      <section id="problem" className="container py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">The real problem</Badge>
          <h2 className="text-4xl font-bold tracking-tight">Choice overload is costing you sales.</h2>
          <p className="mt-4 text-muted-foreground">Shoppers don&apos;t need more products. They need someone who knows which one fits — and the confidence to click buy.</p>
        </div>
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-muted/30 p-7">
            <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-muted-foreground"><ShoppingCart className="h-4 w-4" /> A normal store</div>
            <div className="space-y-6">
              {problems.map((item) => (
                <div key={item.title} className="flex gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-muted-foreground"><item.icon className="h-5 w-5" /></div>
                  <div><div className="font-semibold">{item.title}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-7">
            <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-violet-700"><Bot className="h-4 w-4" /> The same store with Mira</div>
            <div className="space-y-6">
              {answers.map((item) => (
                <div key={item.title} className="flex gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-600 text-white"><item.icon className="h-5 w-5" /></div>
                  <div><div className="font-semibold">{item.title}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* WALKTHROUGH */}
      <section id="product" className="border-y border-border/50 bg-slate-950 py-24 text-white">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-4 border-white/10 bg-white/10 text-violet-200">From hello to checkout</Badge>
            <h2 className="text-4xl font-bold tracking-tight">Four steps. Then it runs itself.</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <Link key={step.n} href={step.href} className="group rounded-2xl border border-white/10 bg-white/5 p-6 transition-colors hover:bg-white/10">
                <div className="text-4xl font-bold text-violet-400/60">{step.n}</div>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.text}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-violet-300 group-hover:gap-2">Open <ArrowRight className="h-3 w-3" /></span>
              </Link>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Button asChild className="bg-white text-violet-700 hover:bg-violet-50"><Link href="/docs">Read the setup guide <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10"><Link href="/downloads">Download for my platform</Link></Button>
          </div>
        </div>
      </section>

      {/* EXPERIENCE */}
      <section className="container py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <Badge variant="secondary" className="mb-4">The shopper experience</Badge>
            <h2 className="text-4xl font-bold tracking-tight">Helpful, then invisible.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">Mira behaves like a brilliant sales assistant who knows the catalogue: she asks what matters, shows one product with real evidence, and disappears so the customer can keep browsing.</p>
            <div className="mt-8 space-y-5">
              {[
                { icon: MessageSquareText, t: "Text, photos and voice", d: "Shoppers type, attach a photo, or speak using their own device. Nothing extra is required from you." },
                { icon: Wallet, t: "A visible spending limit", d: "The budget bar works like a credit-card limit — it makes each decision feel safe and deliberate." },
                { icon: PlugZap, t: "Straight to the product page", d: "No long descriptions in the chat. One card, then a real link to your product." },
                { icon: Mic, t: "Auto-minimize after every reply", d: "The panel collapses back to a floating robot. One tap reopens the conversation." },
              ].map((item) => (
                <div key={item.t} className="flex gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600"><item.icon className="h-5 w-5" /></div>
                  <div><div className="font-semibold">{item.t}</div><p className="mt-1 text-sm text-muted-foreground">{item.d}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <ChatDemo compact />
          </div>
        </div>
      </section>

      {/* PLATFORMS */}
      <section id="platforms" className="border-y border-border/50 bg-muted/20 py-24">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="secondary" className="mb-4">Works where you sell</Badge>
            <h2 className="text-4xl font-bold tracking-tight">One AI. Four ways to install.</h2>
            <p className="mt-4 text-muted-foreground">Grab a ready-made integration below — or use the one-line embed on literally any HTML page.</p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {platforms.map((p) => (
              <div key={p.name} className="surface card-hover flex flex-col p-6">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-600 text-white"><p.icon className="h-5 w-5" /></div>
                <h3 className="mt-5 font-semibold">{p.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
                <a href={p.file} download className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline"><FileDown className="h-4 w-4" /> {p.label}</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PLATFORM ARCHITECTURE / INVESTOR VIEW */}
      <section className="container py-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <Badge variant="secondary" className="mb-4">Built as a real platform</Badge>
            <h2 className="text-4xl font-bold tracking-tight">Every store gets its own brain.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">Mira is not a shared chatbot. Each merchant gets an isolated workspace with its own catalogue, personality, customer memory and sales settings. Long-term memory lives in one central database so returning shoppers get better offers every visit.</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                { icon: ShieldCheck, t: "Hard tenant isolation", d: "Query-level tenant scoping — no cross-store leaks." },
                { icon: Brain, t: "Central preference memory", d: "Consent-based guests, logged-in returning buyers." },
                { icon: Bot, t: "Your brand, your name", d: "Mira only introduces herself with the name you set." },
                { icon: Globe2, t: "Bring your own model", d: "Start on a free Groq key; switch provider later." },
              ].map((item) => (
                <div key={item.t} className="rounded-xl border border-border/70 p-4">
                  <item.icon className="h-4 w-4 text-violet-600" />
                  <div className="mt-2 text-sm font-semibold">{item.t}</div>
                  <div className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.d}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 via-white to-cyan-50 p-8">
            <div className="text-xs font-semibold uppercase tracking-widest text-violet-700">The business model</div>
            <h3 className="mt-4 text-2xl font-bold tracking-tight">SaaS per store, usage-based AI.</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Merchants sign up themselves, connect their catalogue and embed the widget. Plans scale with message volume; the AI provider is swappable, so gross margins improve as the product matures — including the option to run your own model later.</p>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[["4", "platforms"], ["1", "central brain"], ["0", "theme conflicts"]].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-white p-4 shadow-card"><div className="text-2xl font-bold">{v}</div><div className="text-[11px] text-muted-foreground">{l}</div></div>
              ))}
            </div>
            <Button asChild className="mt-7 w-full"><Link href="/pricing">See pricing <ArrowRight className="h-4 w-4" /></Link></Button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-border/50 bg-muted/20 py-24">
        <div className="container max-w-3xl">
          <div className="text-center">
            <Badge variant="secondary" className="mb-4">Questions, answered</Badge>
            <h2 className="text-4xl font-bold tracking-tight">Before you install</h2>
          </div>
          <div className="mt-10 space-y-3">
            {faqs.map((faq) => (
              <details key={faq.q} className="group rounded-2xl border border-border/70 bg-white p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                  {faq.q}<ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-24">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 px-8 py-16 text-center text-white shadow-glow">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-fuchsia-500/30 blur-3xl" />
          <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <div className="relative">
            <Bot className="mx-auto h-10 w-10 text-violet-200" />
            <h2 className="mt-5 text-4xl font-bold tracking-tight">Give your store the assistant it deserves.</h2>
            <p className="mx-auto mt-4 max-w-xl text-violet-100">Create a workspace, connect your products, paste one line. Mira takes it from there.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="bg-white text-violet-700 hover:bg-violet-50"><Link href="/sign-up">Start free <ArrowRight className="h-4 w-4" /></Link></Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 bg-white/10 text-white hover:bg-white/20"><Link href="/docs">Read the docs</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 py-10">
        <div className="container flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-foreground"><span className="text-lg">🤖</span> mira</div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/docs" className="hover:text-foreground">Docs</Link>
            <Link href="/downloads" className="hover:text-foreground">Downloads</Link>
            <Link href="/pricing" className="hover:text-foreground">Pricing</Link>
            <Link href="/dashboard" className="hover:text-foreground">Dashboard</Link>
          </div>
          <div className="text-xs">Persuasion grounded in real product data.</div>
        </div>
      </footer>
    </main>
  );
}
