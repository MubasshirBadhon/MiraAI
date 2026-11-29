"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ name: "", domain: "", brandName: "Mira" });
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Could not create workspace"); return; }
      setApiKey(data.apiKey);
      setStep(1);
    } catch { setError("Could not reach the server."); }
    finally { setBusy(false); }
  }

  if (step === 1) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-2 text-emerald-600"><Check className="h-5 w-5" /><span className="font-semibold">Workspace created</span></div>
        <p className="text-sm text-muted-foreground">Your demo widget key is shown once. Store it safely — the WordPress plugin uses it to send cart and order events.</p>
        <div className="rounded-xl border border-violet-200 bg-slate-950 p-4 font-mono text-xs text-violet-100">{apiKey}</div>
        <Button onClick={() => router.push("/dashboard")} className="w-full">Open dashboard <ArrowRight className="h-4 w-4" /></Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 text-xs font-medium text-violet-600">STEP 1 OF 2 <span className="h-px flex-1 bg-violet-100" /></div>
      <div><Label>Store name</Label><Input className="mt-2" placeholder="Northstar Supply Co." value={values.name} onChange={(e) => setValues({ ...values, name: e.target.value })} /></div>
      <div><Label>Store domain (optional)</Label><Input className="mt-2" placeholder="shop.example.com" value={values.domain} onChange={(e) => setValues({ ...values, domain: e.target.value })} /></div>
      <div><Label>What should shoppers call your assistant?</Label><Input className="mt-2" value={values.brandName} onChange={(e) => setValues({ ...values, brandName: e.target.value })} /></div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Button onClick={create} disabled={busy || !values.name.trim()} className="w-full">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Create workspace
      </Button>
    </div>
  );
}
