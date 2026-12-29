"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Gamepad2, ShieldCheck, ArrowRight, Filter, Users, Coins } from "lucide-react";
import { motion } from "framer-motion";

import { Badge } from "../../../src/components/ui/badge";
import { Button } from "../../../src/components/ui/button";
import { PageHeader } from "../../../src/components/ui/page-header";
import { cn } from "../../../src/lib/utils";
import Drawer from "../../../src/components/Drawer";
import CoinFlipPlayPanel from "../../../src/components/CoinFlipPlayPanel";
import { ONCHAIN_GAMES_CATALOG } from "../../../src/services/typed-api-sdk";
import type { Game } from "../../../src/types/api-client";

const CATEGORIES = [
  { id: "all", label: "All Games" },
  { id: "daily-skill", label: "Free Daily Skill" },
  { id: "PVP / Duel", label: "PVP & Duels" },
  { id: "Table / RNG", label: "Table & Dice" },
  { id: "Jackpot / Pool", label: "Prize Pools" },
] as const;

function GamesPageContent() {
  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [activePlayGame, setActivePlayGame] = useState<Game | null>(null);

  // Deep link from the lobby's "Play" buttons (/games?game=coinflip-duel)
  // opens straight into that game's drawer.
  useEffect(() => {
    const requested = searchParams?.get("game");
    if (!requested) return;
    const match = ONCHAIN_GAMES_CATALOG.find((g) => g.id === requested);
    if (match) {
      setActivePlayGame(match);
    }
  }, [searchParams]);

  const filteredGames = ONCHAIN_GAMES_CATALOG.filter((game) =>
    selectedCategory === "all" ? true : game.category === selectedCategory,
  );

  const handleStartPlay = (game: Game) => {
    setActivePlayGame(game);
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <PageHeader
        icon={<Gamepad2 />}
        title="Games Arena"
        description="Play the free browser-only daily skill challenge or explore the bundled Testnet catalog. Testnet runtime availability and settlement are not verified by this listing."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/verify">
                <ShieldCheck />
                Verify Round Proofs
              </Link>
            </Button>
            <Button asChild variant="brand" size="sm">
              <Link href="/app">Lobby Overview</Link>
            </Button>
          </>
        }
      >
        <div
          role="group"
          aria-label="Filter games by category"
          className="flex flex-wrap items-center gap-2"
        >
          <Filter className="size-4 text-muted-foreground" aria-hidden />
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              aria-pressed={selectedCategory === cat.id}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                selectedCategory === cat.id
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-background/40 text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </PageHeader>

      {(selectedCategory === "all" || selectedCategory === "daily-skill") && (
        <section aria-labelledby="guest-games-title" className="min-w-0 space-y-3">
          <h2 id="guest-games-title" className="text-base font-bold text-foreground">Free daily skill</h2>
          <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-primary/30 bg-card/60 p-5 sm:flex-row sm:items-center" data-testid="signal-run-catalog">
            <div aria-hidden="true" className="grid w-28 shrink-0 grid-cols-3 gap-1 rounded-xl border border-border bg-background p-2">
              {["S", "", "1", "", "×", "", "2", "", "E"].map((tile, i) => (
                <span key={i} className={cn("flex aspect-square items-center justify-center rounded-md text-xs font-bold", tile === "S" ? "bg-primary text-primary-foreground" : tile === "1" ? "border border-primary bg-primary/15 text-primary" : "border border-border bg-card text-foreground")}>{tile}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <Badge variant="outline" className="border-primary/30 text-primary">Guest play</Badge>
              <h3 className="mt-2 text-xl font-bold tracking-tight text-foreground">Signal Run</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Connect numbered relays across three daily route puzzles without retracing your path. Play for 90 seconds or practise untimed. No account, wallet, stakes or prizes.</p>
            </div>
            <Button asChild variant="brand" className="min-h-11 w-full shrink-0 sm:w-auto"><Link href="/play/signal-run" prefetch={false}>Play Signal Run <ArrowRight /></Link></Button>
          </article>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {filteredGames.map((game, idx) => (
          <motion.article
            key={game.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
            className="flex flex-col rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-sm transition-all hover:-translate-y-1 hover:border-primary/50"
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className="rounded-md border-primary/30 text-primary">
                {String(game.category ?? "Arcade")}
              </Badge>
              <span className="inline-flex items-center gap-1 text-right text-xs text-muted-foreground" data-testid="catalog-entry-status">
                <Users className="size-3.5 shrink-0" aria-hidden />
                Availability unverified
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold tracking-tight text-foreground">{game.name}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {typeof game.description === "string"
                ? game.description
                : "Instant smart contract match."}
            </p>

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4 mt-4">
              <div>
                <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                  Min wager
                </p>
                <p className="inline-flex items-center gap-1 font-mono text-base font-bold text-foreground">
                  <Coins className="size-4 text-primary" aria-hidden />
                  {Number(game.wager ?? 5)} XLM
                </p>
              </div>

              <Button
                type="button"
                variant="brand"
                size="sm"
                onClick={() => handleStartPlay(game)}
                data-testid={`btn-play-game-${game.id}`}
              >
                Details
                <ArrowRight />
              </Button>
            </div>
          </motion.article>
        ))}
      </div>

      <Drawer
        open={Boolean(activePlayGame)}
        onClose={() => setActivePlayGame(null)}
        title={activePlayGame ? `Play ${activePlayGame.name}` : "Play Game"}
        side="right"
        testId="play-game-drawer-arena"
      >
        {activePlayGame && (
          <div className="flex flex-col gap-5">
            <p className="text-sm text-muted-foreground">
              {typeof activePlayGame.description === "string"
                ? activePlayGame.description
                : "Instant on-chain duel backed by Stellar smart contract and SHA-256 commit-reveal."}
            </p>

            <CoinFlipPlayPanel testIdSuffix="-arena" />
          </div>
        )}
      </Drawer>
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense
      fallback={<p className="p-8 text-sm text-muted-foreground">Loading games arena…</p>}
    >
      <GamesPageContent />
    </Suspense>
  );
}
