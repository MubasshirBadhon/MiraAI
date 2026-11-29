import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Check, Database, PlugZap, Settings2, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

const sections = [
  { id: "account", n: "1", title: "Create an account and a store workspace", icon: Store },
  { id: "catalogue", n: "2", title: "Connect your products", icon: Database },
  { id: "embed", n: "3", title: "Install the widget", icon: PlugZap },
  { id: "brand", n: "4", title: "Make Mira yours", icon: Settings2 },
  { id: "test", n: "5", title: "Test the full buying flow", icon: Check },
];

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-[#faf9fd]">
      <header className="border-b border-border/60 bg-white">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white">🤖</span> mira</Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link href="/downloads">Downloads</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link href="/"><ArrowLeft className="h-4 w-4" /> Home</Link></Button>
          </div>
        </div>
      </header>

      <div className="container max-w-5xl py-16">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-700"><BookOpen className="h-4 w-4" /> Quick start</div>
          <h1 className="mt-3 text-5xl font-bold tracking-tight">Mira, from zero to live.</h1>
          <p className="mt-4 text-lg text-muted-foreground">Follow these five steps once. After that, Mira runs on your store without you touching it.</p>
        </div>

        <nav className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="surface flex items-center gap-3 p-4 text-sm font-medium hover:border-violet-300">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-700"><s.icon className="h-4 w-4" /></span>
              <span><span className="text-[10px] text-muted-foreground">STEP {s.n}</span><br />{s.title}</span>
            </a>
          ))}
        </nav>

        <div className="mt-12 space-y-6">
          <Section id="account" n="1" title="Create an account and a store workspace">
            <p>Open <Link href="/sign-up" className="font-semibold text-violet-700 underline">/sign-up</Link> and create your account. You&apos;ll be taken to <strong>/onboarding</strong> where you name the store, optionally enter its domain, and choose what shoppers call your assistant.</p>
            <p className="mt-3">After saving, you receive a one-time <strong>API key</strong>. Store it — the WordPress plugin uses it to send cart and order events. Each workspace is completely isolated: its products, chats and customer memory are invisible to every other store.</p>
            <Note>If Clerk keys are not configured, the app runs in demo mode and the workspace is owned by the local demo user. Everything still saves to your database.</Note>
          </Section>

          <Section id="catalogue" n="2" title="Connect your products">
            <p>Go to <strong>Dashboard → Products</strong>. You have three options:</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
              <li><strong>WooCommerce:</strong> Dashboard → Connect store → paste your REST consumer key and secret → then sync products.</li>
              <li><strong>CSV or JSON:</strong> paste the file contents in the importer. Columns like <code>title</code>, <code>price</code>, <code>image_url</code>, <code>url</code>, <code>categories</code> and <code>tags</code> are recognised automatically.</li>
              <li><strong>Custom store:</strong> expose a JSON product endpoint and use the same importer, or POST events to <code>/api/integrations/woocommerce/events</code>.</li>
            </ul>
            <p className="mt-3">Mira can only recommend products that exist here. An empty catalogue means she will ask questions but cannot suggest anything.</p>
          </Section>

          <Section id="embed" n="3" title="Install the widget">
            <p>Use <Link href="/downloads" className="font-semibold text-violet-700 underline">Downloads</Link> for a ready-made plugin or component. On any plain HTML page, paste this before <code>&lt;/body&gt;</code>:</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-violet-100">{`<script>
  window.MIRA_TENANT_ID = "YOUR_TENANT_ID";
  window.MIRA_API_URL = "https://mira.imagiverseit.com";
  // Optional: window.MIRA_CUSTOMER_ID = "logged-in-customer-id";
</script>
<script async src="https://mira.imagiverseit.com/mira-widget.js"></script>`}</pre>
            <p className="mt-4">The widget lives in a Shadow DOM, so your theme&apos;s CSS cannot break it and it cannot break your theme. For WordPress, install the downloaded ZIP and enter the same tenant ID under Settings → Mira.</p>
          </Section>

          <Section id="brand" n="4" title="Make Mira yours">
            <p><strong>Dashboard → Settings</strong> controls the assistant name, greeting, personality, avatar, colour, widget position, auto-minimize, voice input, currency, consent prompt and which persuasion techniques are enabled.</p>
            <p className="mt-3">Mira introduces herself only with the name you set. She never reveals the LLM provider, model name or API key.</p>
          </Section>

          <Section id="test" n="5" title="Test the full buying flow">
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>Open a store page and click the floating robot.</li>
              <li>Set a budget, or say “under 300”. The budget bar appears.</li>
              <li>Mira recommends one product with real price, rating and stock data.</li>
              <li>Click <strong>View product</strong> — it opens your real product page.</li>
              <li>Click <strong>Add to cart</strong>, then <strong>Go to checkout</strong>. The bar drops as items are committed.</li>
              <li>Click <strong>Show me the next one</strong> to continue with the next-highest item inside the remaining budget.</li>
            </ol>
            <p className="mt-4">Admins can open <strong>/admin → System diagnostics</strong> to confirm the database is connected and the AI is in LLM mode rather than rule-based fallback.</p>
          </Section>
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Button asChild><Link href="/downloads">Download for my platform <ArrowRight className="h-4 w-4" /></Link></Button>
          <Button asChild variant="outline"><Link href="/dashboard">Open dashboard</Link></Button>
          <Button asChild variant="outline"><Link href="/admin">Platform admin</Link></Button>
        </div>
      </div>
    </main>
  );
}

function Section({ id, n, title, children }: { id: string; n: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="surface scroll-mt-20 p-7">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-sm font-bold text-white">{n}</span>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      </div>
      <div className="mt-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1">{children}</div>
    </section>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800">{children}</div>;
}
