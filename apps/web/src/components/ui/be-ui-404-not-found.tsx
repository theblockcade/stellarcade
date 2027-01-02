"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

const NOT_FOUND_DEFAULTS = {
  code: "404",
  title: "Page not found",
  description: "The page you are looking for does not exist or has been moved.",
  homeHref: "/",
  homeLabel: "Go home",
  browseHref: "/",
  browseLabel: "Browse pages",
};

export interface NotFoundProps {
  className?: string;
  code?: string;
  title?: string;
  description?: string;
  homeHref?: string;
  homeLabel?: string;
  browseHref?: string;
  browseLabel?: string;
}

interface NotFoundStageProps {
  className?: string;
  children: ReactNode;
}

function NotFoundStage({ className, children }: NotFoundStageProps) {
  return (
    <main
      aria-labelledby="not-found-heading"
      className={cn(
        "flex min-h-dvh w-full min-w-0 flex-col items-center justify-center gap-[24px] px-[24px] py-[clamp(32px,8vh,80px)] text-center sm:gap-8",
        className,
      )}
    >
      {children}
    </main>
  );
}

interface NotFoundActionsProps {
  homeHref?: string;
  homeLabel?: string;
  browseHref?: string;
  browseLabel?: string;
}

function NotFoundActions({
  homeHref = NOT_FOUND_DEFAULTS.homeHref,
  homeLabel = NOT_FOUND_DEFAULTS.homeLabel,
  browseHref = NOT_FOUND_DEFAULTS.browseHref,
  browseLabel = NOT_FOUND_DEFAULTS.browseLabel,
}: NotFoundActionsProps) {
  return (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-center gap-3">
      <Button asChild variant="brand" size="pill" className="min-h-[44px] max-w-full min-w-0 whitespace-normal text-[0.9375rem] [overflow-wrap:anywhere] motion-reduce:transform-none motion-reduce:transition-none">
        <a href={homeHref}>{homeLabel}</a>
      </Button>
      <Button asChild variant="brand-outline" size="pill" className="min-h-[44px] max-w-full min-w-0 whitespace-normal text-[0.9375rem] [overflow-wrap:anywhere] motion-reduce:transform-none motion-reduce:transition-none">
        <a href={browseHref}>{browseLabel}</a>
      </Button>
    </div>
  );
}

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&@$?/\\";
const SCRAMBLE_MS = 700;
const TICK_MS = 45;

function Scramble({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (reduce) {
      setDisplay(text);
      return;
    }

    const chars = text.split("");
    const start = performance.now();
    let raf = 0;
    let last = 0;

    const loop = (now: number) => {
      if (now - last >= TICK_MS) {
        last = now;

        const progress = Math.min((now - start) / SCRAMBLE_MS, 1);
        const settled = Math.floor(progress * chars.length);

        setDisplay(
          chars
            .map((ch, i) =>
              i < settled || ch === " "
                ? ch
                : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            )
            .join(""),
        );
      }

      if (now - start < SCRAMBLE_MS) {
        raf = requestAnimationFrame(loop);
      } else {
        setDisplay(text);
      }
    };

    raf = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(raf);
  }, [text, reduce]);

  return <span className="tabular-nums">{display}</span>;
}

export function NotFoundGlitch({
  className,
  code = NOT_FOUND_DEFAULTS.code,
  title = NOT_FOUND_DEFAULTS.title,
  description = NOT_FOUND_DEFAULTS.description,
  homeHref,
  homeLabel,
  browseHref,
  browseLabel,
}: NotFoundProps) {
  return (
    <NotFoundStage className={className}>
      {/* The animated code is decorative; the stable title below identifies
          the page. Limit the graphic to the viewport at enlarged text sizes. */}
      <div aria-hidden="true" data-not-found-code className="group relative max-w-full select-none font-bold leading-none tracking-tighter text-foreground [font-family:var(--font-display)] [font-size:min(clamp(7rem,24vw,16rem),46vw)]">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 text-[#ff0040] opacity-0 mix-blend-screen transition-[transform,opacity] duration-150 ease-out group-hover:translate-x-[3px] group-hover:opacity-70 motion-reduce:hidden"
        >
          <Scramble text={code} />
        </span>

        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 text-[#00e5ff] opacity-0 mix-blend-screen transition-[transform,opacity] duration-150 ease-out group-hover:-translate-x-[3px] group-hover:opacity-70 motion-reduce:hidden"
        >
          <Scramble text={code} />
        </span>

        <div className="relative">
          <Scramble text={code} />
        </div>
      </div>

      <div className="flex max-w-full min-w-0 flex-col items-center gap-2">
        <h1 id="not-found-heading" className="max-w-full text-2xl font-bold leading-tight text-foreground [overflow-wrap:anywhere]">{title}</h1>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{description}</p>
      </div>

      <NotFoundActions
        homeHref={homeHref}
        homeLabel={homeLabel}
        browseHref={browseHref}
        browseLabel={browseLabel}
      />
    </NotFoundStage>
  );
}
