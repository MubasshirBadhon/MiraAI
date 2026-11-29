"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmbedSnippet({ tenantId, apiUrl }: { tenantId: string; apiUrl: string }) {
  const [copied, setCopied] = useState(false);
  const snippet = `<script>
  window.MIRA_TENANT_ID = "${tenantId}";
  window.MIRA_API_URL = "${apiUrl}";
  // Optional: window.MIRA_CUSTOMER_ID = "cus_123";
</script>
<script async src="${apiUrl}/mira-widget.js"></script>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <div className="relative rounded-xl border border-violet-200 bg-slate-950 p-4">
      <Button size="sm" variant="secondary" onClick={copy} className="absolute right-3 top-3 h-7 px-2 text-[11px]">
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "Copied" : "Copy"}
      </Button>
      <pre className="overflow-x-auto whitespace-pre-wrap pr-16 font-mono text-[11px] leading-relaxed text-violet-100">{snippet}</pre>
    </div>
  );
}
