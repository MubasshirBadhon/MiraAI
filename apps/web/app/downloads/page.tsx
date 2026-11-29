import Link from "next/link";
import { ArrowLeft, Code2, FileArchive, FileCode2, FileText, Globe2, Store } from "lucide-react";
import { Button } from "@/components/ui/button";

const downloads = [
  {
    name: "WordPress + WooCommerce plugin",
    description: "Complete plugin: settings page, front-end embed, [mira_chat] shortcode, WooCommerce cart/order events and product REST endpoint.",
    href: "/downloads/mira-wordpress-plugin.zip",
    file: "mira-wordpress-plugin.zip",
    icon: Store,
    primary: true,
  },
  {
    name: "Next.js component",
    description: "Typed App Router client component using next/script. Pass tenantId, apiUrl and an optional logged-in customer ID.",
    href: "/downloads/examples/nextjs/MiraWidget.tsx",
    file: "MiraWidget.tsx",
    icon: Code2,
  },
  {
    name: "PHP helper",
    description: "Framework-agnostic class that prints a safe embed snippet with your tenant ID, colour, avatar and position.",
    href: "/downloads/examples/php/mira-widget.php",
    file: "mira-widget.php",
    icon: Globe2,
  },
  {
    name: "Python helper",
    description: "Standard-library snippet builder for Jinja templates, plus a ready Flask product-page example.",
    href: "/downloads/examples/python/mira_widget.py",
    file: "mira_widget.py",
    icon: FileCode2,
  },
  {
    name: "Flask example",
    description: "Minimal Flask app showing how to inject Mira for a signed-in customer on a product page.",
    href: "/downloads/examples/python/flask_example.py",
    file: "flask_example.py",
    icon: FileCode2,
  },
];

const guides = [
  { name: "Setup guide", href: "/downloads/DATABASE_CONNECTION.md" },
  { name: "Environment variables", href: "/downloads/ENVIRONMENT.md" },
  { name: "Render free deployment", href: "/downloads/RENDER_FREE.md" },
  { name: "Full deployment guide", href: "/downloads/DEPLOYMENT.md" },
  { name: "All platform examples", href: "/downloads/examples/README.md" },
];

export default function DownloadsPage() {
  return (
    <main className="min-h-screen bg-[#faf9fd]">
      <header className="border-b border-border/60 bg-white">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl"><span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-500 text-lg text-white">🤖</span> mira</Link>
          <Button asChild variant="ghost" size="sm"><Link href="/"><ArrowLeft className="h-4 w-4" /> Home</Link></Button>
        </div>
      </header>

      <div className="container max-w-6xl py-16">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-violet-700">Integrations</div>
          <h1 className="mt-3 text-5xl font-bold tracking-tight">Download Mira for your store</h1>
          <p className="mt-4 text-lg text-muted-foreground">Pick your platform. Every file below is ready to use — no build step, no private keys, no theme rewriting.</p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {downloads.map((d) => (
            <div key={d.name} className={`surface card-hover flex flex-col p-6 ${d.primary ? "border-violet-300 bg-gradient-to-br from-violet-50 to-white" : ""}`}>
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet-600 text-white"><d.icon className="h-5 w-5" /></div>
              <h2 className="mt-5 text-lg font-semibold">{d.name}</h2>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{d.description}</p>
              <a href={d.href} download className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700">
                <FileArchive className="h-4 w-4" /> Download {d.file}
              </a>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-8 lg:grid-cols-2">
          <div className="surface p-6">
            <h2 className="text-lg font-semibold">One-line embed (any HTML site)</h2>
            <p className="mt-1 text-sm text-muted-foreground">Replace the tenant ID with the one from your dashboard, then paste before <code>&lt;/body&gt;</code>.</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-violet-100">{`<script>
  window.MIRA_TENANT_ID = "YOUR_TENANT_ID";
  window.MIRA_API_URL = "https://mira.imagiverseit.com";
</script>
<script async src="https://mira.imagiverseit.com/mira-widget.js"></script>`}</pre>
            <p className="mt-3 text-xs text-muted-foreground">Get your tenant ID from Dashboard → Connect store. For logged-in customers set <code>window.MIRA_CUSTOMER_ID</code>.</p>
          </div>
          <div className="surface p-6">
            <h2 className="text-lg font-semibold">Guides</h2>
            <div className="mt-4 divide-y divide-border/60">
              {guides.map((g) => (
                <a key={g.name} href={g.href} target="_blank" className="flex items-center justify-between py-3 text-sm hover:text-violet-700">
                  <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-violet-600" /> {g.name}</span>
                  <span className="text-xs text-muted-foreground">Open ↗</span>
                </a>
              ))}
            </div>
            <div className="mt-5 rounded-xl bg-violet-50 p-4 text-xs leading-relaxed text-violet-900">
              Need a full walkthrough? <Link href="/docs" className="font-semibold underline">Read the step-by-step docs →</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
