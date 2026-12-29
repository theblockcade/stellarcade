"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ArrowUpRight, ShieldCheck, Timer, CalendarDays, Gamepad2, X } from "lucide-react";
import { Badge } from "../../../src/components/ui/badge";
import { Button } from "../../../src/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "../../../src/components/ui/sheet";
import { ONCHAIN_GAMES_CATALOG } from "../../../src/services/typed-api-sdk";
import type { Game } from "../../../src/types/api-client";
import { SignalRunArt, ContractArt } from "./game-art";

function CatalogDetails({ game, open, onOpenChange }: { game: Game; open: boolean; onOpenChange: (open: boolean) => void }) {
  const description = typeof game.description === "string" ? game.description : "Bundled Testnet contract entry.";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button variant="outline" className="min-h-11 w-full justify-between rounded-lg text-foreground" aria-label={`Details: ${game.name}`} data-testid={`btn-play-game-${game.id}`}>
          Details <ArrowRight />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-full gap-5 overflow-y-auto p-5 motion-reduce:animate-none motion-reduce:transition-none sm:max-w-md sm:p-6" data-testid="play-game-drawer-arena">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="outline" className="border-border text-muted-foreground">Testnet catalogue</Badge>
          <SheetClose asChild><Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label="Close details"><X /></Button></SheetClose>
        </div>
        <div className="aspect-[320/132] rounded-xl border border-border bg-card overflow-hidden"><ContractArt gameId={game.id} /></div>
        <div>
          <SheetTitle className="text-2xl font-bold tracking-tight">{game.name}</SheetTitle>
          <SheetDescription className="mt-2 text-sm leading-relaxed">{description}</SheetDescription>
        </div>
        <dl className="grid gap-4 rounded-xl border border-border bg-card p-4 text-sm">
          <div><dt className="text-muted-foreground">Contract module</dt><dd className="mt-1 break-all font-mono text-foreground">{String(game.contract ?? "Not specified")}</dd></div>
          <div><dt className="text-muted-foreground">Category</dt><dd className="mt-1 text-foreground">{String(game.category ?? "Arcade")}</dd></div>
          <div><dt className="text-muted-foreground">Availability</dt><dd className="mt-1 font-semibold text-foreground">Unverified</dd></div>
        </dl>
        <p className="rounded-xl border border-border p-4 text-sm leading-relaxed text-muted-foreground">This is a read-only catalogue entry. Contract deployment, runtime availability and settlement are not verified here. Testnet assets have no real-world monetary value.</p>
        <div className="mt-auto"><SheetClose asChild><Button variant="outline" className="min-h-11 w-full">Back to arcade</Button></SheetClose></div>
      </SheetContent>
    </Sheet>
  );
}

function GamesPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const requested = searchParams?.get("game") ?? null;
  const [activeGameId, setActiveGameId] = useState<string | null>(null);

  // Preserve existing /games?game= links as read-only, game-specific details.
  useEffect(() => {
    setActiveGameId(ONCHAIN_GAMES_CATALOG.some(game => game.id === requested) ? requested : null);
  }, [requested]);

  function changeDetails(gameId: string, open: boolean) {
    setActiveGameId(open ? gameId : null);
    if (!open && requested === gameId) {
      const params = new URLSearchParams(searchParams?.toString());
      params.delete("game");
      const query = params.toString();
      router.replace(query ? `/games?${query}` : "/games", { scroll: false });
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Games Arena</h1>
        <p className="text-sm text-muted-foreground">Find your next challenge.</p>
      </header>

      <section aria-labelledby="guest-games-title" className="min-w-0">
        <article className="relative isolate grid overflow-hidden rounded-2xl border border-primary/30 bg-card lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]" data-testid="signal-run-catalog">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,var(--sc-accent-glow),transparent_63%)] opacity-30" />
          <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-5 sm:p-7 xl:p-9">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary/15 text-primary border border-primary/35"><span className="size-1.5 rounded-full bg-primary" /> Play now</Badge>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Free daily skill</span>
            </div>
            <div className="space-y-2">
              <h2 id="guest-games-title" className="text-[clamp(2.25rem,5vw,4rem)] leading-none font-bold tracking-[-.065em] text-foreground">Signal<span className="text-primary"> Run.</span></h2>
              <p className="max-w-md text-base leading-relaxed text-foreground/90">Light the relays in order. Leave no way back. Three route puzzles, one new challenge every day.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><Timer className="size-4 text-primary" aria-hidden />90s or untimed</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-primary" aria-hidden />Daily boards</span>
            </div>
            <div className="flex w-full flex-col items-start gap-2">
              <Button asChild variant="brand" size="pill" className="min-h-12 w-full justify-between px-5 sm:w-auto sm:min-w-48">
                <Link href="/play/signal-run" prefetch={false}>Play Signal Run <ArrowRight className="size-5" /></Link>
              </Button>
              <p className="text-xs leading-relaxed text-muted-foreground">No account, wallet, stakes or prizes.</p>
            </div>
          </div>
          <figure className="flex min-w-0 flex-col items-center justify-center gap-2 border-t border-border bg-background/35 px-5 py-5 lg:border-t-0 lg:border-l lg:p-7">
            <div className="flex h-52 w-full items-center justify-center sm:h-56 lg:h-72 xl:h-80"><SignalRunArt /></div>
            <figcaption className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Route illustration</figcaption>
          </figure>
        </article>
      </section>

      <section className="min-w-0 space-y-4" aria-labelledby="onchain-games-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="onchain-games-title" className="text-2xl font-bold tracking-tight text-foreground">On-chain games</h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">Experimental Testnet catalogue. These entries are details-only; live availability and settlement are not verified.</p>
          </div>
          <Badge variant="outline" className="border-border text-muted-foreground">Testnet only</Badge>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ONCHAIN_GAMES_CATALOG.map(game => (
            <article key={game.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card" data-testid={`catalog-card-${game.id}`}>
              <div className="aspect-[320/132] overflow-hidden border-b border-border bg-background/60"><ContractArt gameId={game.id} /></div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{String(game.category ?? "Arcade")}</span>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold leading-tight text-foreground">{game.name}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{typeof game.description === "string" ? game.description : "Bundled Testnet contract entry."}</p>
                </div>
                <p className="mt-auto flex items-center gap-1.5 text-xs text-muted-foreground" data-testid="catalog-entry-status"><span className="size-2 shrink-0 rounded-full border border-current" aria-hidden />Availability unverified</p>
                <CatalogDetails game={game} open={activeGameId === game.id} onOpenChange={open => changeDetails(game.id, open)} />
              </div>
            </article>
          ))}
        </div>
        <nav aria-label="Additional arcade tools" className="flex flex-wrap gap-x-5 gap-y-1 border-t border-border pt-3">
          <Link prefetch={false} href="/verify" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"><ShieldCheck className="size-4" /> Verify Round Proofs <ArrowUpRight className="size-3" /></Link>
          <Link prefetch={false} href="/app" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"><Gamepad2 className="size-4" /> Lobby Overview <ArrowUpRight className="size-3" /></Link>
        </nav>
      </section>
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted-foreground">Loading games arena.</p>}>
      <GamesPageContent />
    </Suspense>
  );
}
