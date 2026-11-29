import { Sparkles, ArrowUpRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Static, pixel-accurate preview of the live widget used on marketing + dashboard. */
export function ChatDemo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn("w-full max-w-[380px] overflow-hidden rounded-[24px] border border-white/15 bg-white shadow-[0_30px_90px_-20px_rgba(60,30,150,.6)]", className)}>
      <div className="bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-600 px-4 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/20 text-2xl">🤖</div>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-sm font-semibold">Mira <span className="h-2 w-2 rounded-full bg-emerald-300" /></div>
            <div className="text-[11px] text-white/75">Your personal shopping companion</div>
          </div>
          <div className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-medium">LIVE</div>
        </div>
      </div>

      <div className="border-b border-violet-100 bg-violet-50/60 px-4 py-3">
        <div className="mb-1.5 flex justify-between text-[11px] text-violet-700">
          <span className="font-semibold">Shopping budget</span>
          <span>$187 left of $500</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-violet-200">
          <div className="h-full w-[37%] rounded-full bg-gradient-to-r from-violet-500 to-cyan-400" />
        </div>
      </div>

      <div className="space-y-3 bg-[#fbfaff] px-4 py-5">
        <div className="flex justify-end">
          <div className="max-w-[85%] rounded-2xl rounded-br-md bg-violet-600 px-3.5 py-2.5 text-[13px] text-white">
            I need headphones under $500. Something good for flights.
          </div>
        </div>
        <div className="flex justify-start">
          <div className="max-w-[92%] rounded-2xl rounded-bl-md bg-[#f0eef7] px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">
            Good instinct. The <strong>Aurora Wireless Headphones</strong> are $289 — and they&apos;re rated 4.8 across 1,247 reviews. With 40 hours of battery, your whole flight goes quiet. Want me to add them?
            {!compact && (
              <div className="mt-3 overflow-hidden rounded-xl border border-violet-100 bg-white shadow-sm">
                <div className="flex gap-3 p-2.5">
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-100 to-cyan-50 text-xl">🎧</div>
                  <div className="min-w-0">
                    <div className="text-[9px] font-bold uppercase tracking-widest text-violet-600">Customer favourite</div>
                    <div className="truncate text-[13px] font-semibold text-slate-900">Aurora Wireless Headphones</div>
                    <div className="text-sm font-bold text-slate-900">$289</div>
                  </div>
                </div>
                <div className="flex gap-2 px-2.5 pb-2.5">
                  <button className="flex-1 rounded-lg border border-violet-200 py-1.5 text-[11px] font-medium text-violet-700">View product <ArrowUpRight className="inline h-3 w-3" /></button>
                  <button className="flex-1 rounded-lg bg-violet-600 py-1.5 text-[11px] font-medium text-white"><Plus className="inline h-3 w-3" /> Add to cart</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-violet-100 bg-white px-3 py-3">
        <div className="flex-1 rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-2 text-[12px] text-slate-400">Ask Mira anything…</div>
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-violet-600 text-white">➤</div>
      </div>
      <div className="flex items-center justify-center gap-1.5 border-t border-violet-50 bg-white py-2 text-[10px] text-slate-400">
        <Sparkles className="h-3 w-3 text-violet-500" /> One recommendation at a time — always within budget
      </div>
    </div>
  );
}
