"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, PlugZap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function ConnectForm() {
  const router = useRouter();
  const [form, setForm] = useState({ baseUrl: "", consumerKey: "", consumerSecret: "", currency: "USD" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform: "WOOCOMMERCE", ...form }),
      });
      const data = await response.json();
      setMessage({ ok: response.ok, text: response.ok ? "Connected! Your store is ready to sync." : data.error || "Connection failed" });
      if (response.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "Could not reach the server." });
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div><Label>Store URL</Label><Input className="mt-2" placeholder="https://shop.example.com" value={form.baseUrl} onChange={(e) => setForm({ ...form, baseUrl: e.target.value })} required /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label>Consumer key</Label><Input className="mt-2" placeholder="ck_…" value={form.consumerKey} onChange={(e) => setForm({ ...form, consumerKey: e.target.value })} required /></div>
        <div><Label>Consumer secret</Label><Input className="mt-2" type="password" placeholder="cs_…" value={form.consumerSecret} onChange={(e) => setForm({ ...form, consumerSecret: e.target.value })} required /></div>
      </div>
      <div><Label>Currency</Label><Input className="mt-2" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
      {message && <p className={`flex items-center gap-2 text-xs ${message.ok ? "text-emerald-600" : "text-red-600"}`}>{message.ok ? <CheckCircle2 className="h-4 w-4" /> : null}{message.text}</p>}
      <Button type="submit" disabled={busy}><PlugZap className="h-4 w-4" />{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Test & connect"}</Button>
    </form>
  );
}
