/** Produce a ready-to-copy embed snippet after bundling the widget. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const outDir = resolve(root, "dist");
mkdirSync(outDir, { recursive: true });

const html = `<!-- Mira — one-line embed. Replace TENANT_ID and the script URL. -->
<script>
  window.MIRA_TENANT_ID = "TENANT_ID";
  window.MIRA_API_URL = "https://api.mira.app";
  // Optional: pass a logged-in customer id for long-term memory.
  // window.MIRA_CUSTOMER_ID = "cus_123";
</script>
<script async src="https://api.mira.app/mira-widget.js"></script>

<!-- Alternative: configure entirely with data attributes -->
<!--
<script async
  src="https://api.mira.app/mira-widget.js"
  data-tenant="TENANT_ID"
  data-api="https://api.mira.app"
  data-name="Mira"
  data-color="#7C5CFC"
  data-avatar="🤖"
  data-position="bottom-right"
  data-auto-minimize="true"
  data-consent="true"
  data-voice="false">
</script>
-->

<!-- Voice input uses the shopper's own browser (Web Speech API). Set
     data-voice="true" to enable the microphone button; no server key needed.
     Shoppers can also attach photos directly in the chat. -->
`;

writeFileSync(resolve(outDir, "embed.html"), html, "utf8");
console.log("✅ Wrote dist/embed.html");
