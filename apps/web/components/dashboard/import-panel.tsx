"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea, Label } from "@/components/ui/input";

type Source = "csv" | "json" | "woocommerce";

export function ImportPanel() {
  const router = useRouter();
  const [source, setSource] = useState<Source>("csv");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function run() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source, content }),
      });
      const data = await response.json();
      setMessage({
        ok: response.ok,
        text: response.ok
          ? `Imported ${data.imported} products${data.errors?.length ? `, ${data.errors.length} rows skipped` : ""}.`
          : data.error || "Import failed",
      });
      if (response.ok) { setContent(""); router.refresh(); }
    } catch {
      setMessage({ ok: false, text: "Could not reach the server." });
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file?: File) {
    if (!file) return;
    const text = await file.text();
    setContent(text.slice(0, 2_000_000));
    setSource(file.name.toLowerCase().endsWith(".json") ? "json" : "csv");
  }

  return (
    <div className="surface p-5">
      <div className="flex items-center gap-2"><UploadCloud className="h-5 w-5 text-violet-600" /><h2 className="font-semibold">Import products</h2></div>
      <p className="mt-1 text-xs text-muted-foreground">CSV, JSON or straight from WooCommerce.</p>

      <div className="mt-4 flex gap-1 rounded-lg bg-muted p-1">
        {(["csv", "json", "woocommerce"] as Source[]).map((s) => (
          <button key={s} onClick={() => setSource(s)} className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium capitalize transition-colors ${source === s ? "bg-white text-violet-700 shadow-sm" : "text-muted-foreground"}`}>
            {s === "woocommerce" ? "WooCommerce" : s.toUpperCase()}
          </button>
        ))}
      </div>

      {source === "woocommerce" ? (
        <div className="mt-4 rounded-lg border border-violet-100 bg-violet-50/60 p-3 text-xs text-violet-900">
          Connect your WooCommerce store under <a href="/dashboard/connect" className="font-semibold underline">Connect store</a>, then come back and sync. Mira will fetch all published products automatically.
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between">
            <Label>Product data</Label>
            <button onClick={() => fileRef.current?.click()} className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline"><FileUp className="h-3.5 w-3.5" /> Upload file</button>
            <input ref={fileRef} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={source === "csv" ? "title,price,description,image_url,url,categories,tags\nAurora Headphones,289,Great sound,…" : '[{"title":"Aurora","price":289,"image_url":"…"}]'}
            className="mt-2 min-h-[150px] font-mono text-xs"
          />
        </>
      )}

      {message && <p className={`mt-3 text-xs ${message.ok ? "text-emerald-600" : "text-red-600"}`}>{message.text}</p>}
      <Button className="mt-4 w-full" onClick={run} disabled={busy || (source !== "woocommerce" && !content.trim())}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {source === "woocommerce" ? "Sync from WooCommerce" : "Import products"}
      </Button>
    </div>
  );
}
