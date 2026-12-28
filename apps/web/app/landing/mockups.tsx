import { Lock, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Static hero product previews — not screenshots of real screens, but
 * grounded in the real fairness/settlement flow (commit-reveal proof,
 * verified client-side by @stellarcade/sdk's fairness.ts) rather than
 * invented UI. Built on shadcn's Card/Badge (21st.dev) instead of the
 * hand-rolled ".pcard" markup this pattern is inspired by.
 *
 * Styling moved from mockups.module.css to Tailwind utilities. The
 * near-solid rgba(10,10,10,.85) background is deliberate: --bg-card is only
 * ~5% white, which let the NeonMesh animation show straight through.
 */

const CARD =
  "w-[min(65vw,16.25rem)] max-w-full min-w-0 gap-3 rounded-[20px] bg-[rgba(10,10,10,0.85)] p-4.5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-[16px]";
const CARD_COMPACT = "w-[min(65vw,13.75rem)]";
const CARD_TOP =
  "flex flex-wrap items-center justify-between gap-2 text-xs font-semibold tracking-[0.04em] text-muted-foreground uppercase";
const FIELD = "flex flex-col gap-1";
const LABEL = "text-[10px] font-bold tracking-[0.08em] text-muted-foreground";
const MONO = "font-mono text-xs text-foreground";
const MINI_ROWS = "flex flex-col gap-2";
const MINI_ROW = "flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground";
const CHIP =
  "inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold text-muted-foreground";
const CHIP_ON = "bg-[color:var(--accent-glow)] text-primary";

export function FairnessProofMockup() {
  return (
    <Card className={CARD}>
      <div className={CARD_TOP}>
        <span>Illustrative proof</span>
        <ShieldCheck size={16} className="text-primary" />
      </div>

      <div className={FIELD}>
        <div className={LABEL}>COMMITMENT HASH</div>
        <div className={MONO}>SHA-256(value)</div>
      </div>

      <div className={FIELD}>
        <div className={LABEL}>COMMITMENT CHECK</div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xl font-bold">Example</span>
          <Badge className="border-none bg-emerald-500/18 text-emerald-400">
            Not live data
          </Badge>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <span className={cn(CHIP, CHIP_ON)}>Commitment</span>
        <span className={cn(CHIP, CHIP_ON)}>Reveal value</span>
        <span className={CHIP}>
          <Lock size={11} /> Example only
        </span>
      </div>
    </Card>
  );
}

export function PrizePoolMockup() {
  return (
    <Card className={cn(CARD, CARD_COMPACT)}>
      <div className={CARD_TOP}>
        <span>Network scope</span>
        <span
          className="size-2 rounded-full bg-primary/60"
          aria-hidden="true"
        />
      </div>
      <div className="text-2xl font-bold tracking-[-0.02em]">Testnet only</div>
      <div className={MINI_ROWS}>
        <div className={MINI_ROW}>
          <span className={MONO}>Asset value</span>
          <b className="text-emerald-500">None</b>
        </div>
        <div className={MINI_ROW}>
          <span className={MONO}>External audit</span>
          <b className="text-emerald-500">Not published</b>
        </div>
        <div className={MINI_ROW}>
          <span className={MONO}>Live availability</span>
          <b>Unverified</b>
        </div>
      </div>
    </Card>
  );
}

export function QuestMockup() {
  return (
    <Card className={cn(CARD, CARD_COMPACT)}>
      <div className={CARD_TOP}>
        <span>Evidence</span>
        <span>◇</span>
      </div>
      <div className="text-sm font-semibold">Development review</div>
      <div className="h-1.5 overflow-hidden rounded-full bg-card" aria-hidden="true">
        <div className="h-full rounded-full bg-primary" style={{ width: "50%" }} />
      </div>
      <div className={MINI_ROWS}>
        <div className={MINI_ROW}>
          <span>Source and tests</span>
          <b>Illustrative</b>
        </div>
      </div>
    </Card>
  );
}
