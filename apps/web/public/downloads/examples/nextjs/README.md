# Mira widget in Next.js (App Router)

[`MiraWidget.tsx`](./MiraWidget.tsx) is a client component that loads `${API_URL}/mira-widget.js` exactly once with `next/script` (`strategy="afterInteractive"`), publishes the Mira globals before the script executes, and cleans up its host/globals on unmount.

## Install

1. Copy `MiraWidget.tsx` into your app, e.g. `components/MiraWidget.tsx`.
2. Set the server-side env vars (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`, `WIDGET_ALLOWED_ORIGINS`) as described in [`../../.env.example`](../../.env.example). `NEXT_PUBLIC_*` values are compiled into the client bundle, so rebuild after changing them.
3. Mount the component once in a layout. Root layouts survive client-side navigation; mounting in a page component will unmount/remount the widget as shoppers navigate.

```tsx
// app/layout.tsx
import { MiraWidget } from "@/components/MiraWidget";
import { auth } from "@/lib/auth"; // your auth provider (Clerk, NextAuth, custom)

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <html lang="en">
      <body>
        {children}
        <MiraWidget
          tenantId={process.env.NEXT_PUBLIC_MIRA_TENANT_ID!}
          apiUrl={process.env.NEXT_PUBLIC_API_URL}
          customerId={session?.user?.id} // omit when anonymous
          position="bottom-right"
          primaryColor="#7C5CFC"
          avatar="🤖"
          autoMinimize
          voice={false}
        />
      </body>
    </html>
  );
}
```

With Clerk, replace the `auth()` line with `import { auth } from "@clerk/nextjs/server"; const { userId } = await auth();` and pass `customerId={userId ?? undefined}`. Never pass an email, access token or API key as `customerId` — it is an opaque identifier only.

## Props

| Prop | Type | Default | Effect |
| --- | --- | --- | --- |
| `tenantId` | `string` | — (required) | `window.MIRA_TENANT_ID`; component renders nothing when empty |
| `apiUrl` | `string` | `NEXT_PUBLIC_API_URL` or `https://api.mira.app` | `window.MIRA_API_URL`; script loads from `${apiUrl}/mira-widget.js` |
| `customerId` | `string` | unset | `window.MIRA_CUSTOMER_ID`; omit for anonymous shoppers |
| `position` | `"bottom-right" \| "bottom-left"` | `"bottom-right"` | `window.MIRA_CONFIG.position` + `data-position` |
| `primaryColor` | `string` | `#7C5CFC` | `window.MIRA_CONFIG.primaryColor` + `data-color` |
| `avatar` | `string` | `"🤖"` | `window.MIRA_CONFIG.avatar` + `data-avatar` |
| `autoMinimize` | `boolean` | `true` | `window.MIRA_CONFIG.autoMinimize` + `data-auto-minimize` |
| `voice` | `boolean` | `false` | `window.MIRA_CONFIG.voice` (forward-compatible; ignored by builds without voice UI) |

The file also exports the `MiraConfig`, `MiraWidgetProps` types and augments `window` with typed Mira globals, so accessing `window.MIRA_CONFIG` elsewhere in TypeScript is type-safe.

## Notes

- **One tenant per page.** `next/script` de-duplicates by script id; nested instances share the ref-counted globals and a single script.
- **Customer id timing.** The widget reads globals once at boot. If a shopper logs in *after* the widget has loaded, pass the new id on a fresh page load (or remount the component) for long-term memory to activate.
- **Cleanup.** On final unmount the component removes `#mira-widget-host` and deletes the globals. `next/script` keeps the fetched script cached in the page; that is intentional so a StrictMode dev double-effect does not reload the IIFE.
- **CORS.** Add your storefront origin (e.g. `https://shop.example.com`) to `WIDGET_ALLOWED_ORIGINS` on the Mira server, or chat calls will be blocked. The tenant API key must stay server-side.
- **Self-hosted / custom domain.** For the free Render deployment both public URLs are `https://mira.imagiverseit.com`, giving `https://mira.imagiverseit.com/mira-widget.js`. See [`../../RENDER_FREE.md`](../../RENDER_FREE.md).
