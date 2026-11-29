import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mira — The AI that turns browsers into buyers",
  description:
    "Mira is a floating AI shopping companion that uses memory, timing and ethical persuasion to help stores sell more — one product at a time.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    title: "Mira — Your most persuasive sales agent",
    description: "Human-level persuasion, memory and timing, embedded in any store in one line of code.",
    type: "website",
  },
};

function MaybeClerk({ children }: { children: React.ReactNode }) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return <>{children}</>;
  return <ClerkProvider>{children}</ClerkProvider>;
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <MaybeClerk>
      <html lang="en">
        <body className="min-h-screen bg-background">{children}</body>
      </html>
    </MaybeClerk>
  );
}
