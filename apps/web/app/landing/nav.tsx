"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Landing sections the nav tracks for scroll-spy highlighting. */
const SECTIONS = [
  { id: "fairness", label: "Fairness" },
  { id: "platforms", label: "Platforms" },
  { id: "faq", label: "FAQ" },
];

/** Nav link chrome, shared by the tracked-section links and the Docs link. */
const NAV_LINK =
  "rounded-full px-3.5 py-2 text-[.8125rem] font-semibold text-muted-foreground transition-colors hover:bg-card hover:text-foreground max-[720px]:px-3.5 max-[720px]:py-3";

function SectionLinks({ section, close }: { section: string | null; close: () => void }) {
  return (
    <>
      {SECTIONS.map((s) => (
        <a
          key={s.id}
          href={`#${s.id}`}
          aria-current={section === s.id ? "location" : undefined}
          className={cn(NAV_LINK, section === s.id && "bg-[color:var(--accent-glow)] text-primary")}
          onClick={(event) => {
            if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) close();
          }}
        >
          {s.label}
        </a>
      ))}
      <a
        href="https://docs.stellarcade.xyz"
        target="_blank"
        rel="noopener noreferrer"
        className={NAV_LINK}
      >
        Docs
      </a>
    </>
  );
}
/**
 * In-flow, scroll-spy landing nav. Same interaction shape as most modern
 * marketing sites (fixed pill bar and active-section highlighting): observe each tracked
 * section while it is in the viewport's upper-middle band. Native fragment
 * links retain query parameters, browser history, and the focus destination.
 *
 * Styling moved from nav.module.css to Tailwind utilities. The one thing to
 * preserve carefully: below 720px the link row collapses out of the pill and
 * re-opens as a wrapped row beneath the other controls, which is why the
 * responsive groups place links in their actual visual and keyboard order.
 */
export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | null>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const lastNavFocus = useRef<HTMLElement | null>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 720px)");
    const onBreakpoint = (event: MediaQueryListEvent) => {
      if (event.matches) setOpen(false);
      const previous = lastNavFocus.current;
      const nav = navRef.current;
      if (!previous || !nav || !document.hasFocus() || previous.getClientRects().length) return;
      // Only repair focus if the breakpoint hid its previous nav control. Do not
      // take focus back from page content or browser chrome after rotation/resize.
      const active = document.activeElement;
      if (active !== previous && active !== document.body) return;
      if (!event.matches) {
        menuRef.current?.focus();
        return;
      }
      const destination = previous === menuRef.current ? "/app" : previous.getAttribute("href");
      const visibleEquivalent = [...nav.querySelectorAll<HTMLAnchorElement>("a[href]")]
        .find(link => link.getAttribute("href") === destination && link.getClientRects().length);
      visibleEquivalent?.focus();
    };
    desktop.addEventListener("change", onBreakpoint);
    return () => desktop.removeEventListener("change", onBreakpoint);
  }, []);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const targets = SECTIONS.map((s) => document.getElementById(s.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setSection(entry.target.id);
          } else {
            setSection((prev) => (prev === entry.target.id ? null : prev));
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    targets.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative z-60 flex justify-center px-[16px] pt-4 lg:sticky lg:top-0">
      <nav
        ref={navRef}
        className="flex w-full max-w-[900px] min-w-0 flex-wrap items-center gap-2 rounded-[28px] border border-[color:var(--glass-border)] bg-[rgba(5,5,5,0.72)] p-2.5 backdrop-blur-[14px]"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open || !menuRef.current?.getClientRects().length) return;
          event.preventDefault();
          close();
          menuRef.current.focus();
        }}
        onFocusCapture={(event) => { lastNavFocus.current = event.target; }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            lastNavFocus.current = null;
            if (open) close();
          }
        }}
      >
        <Link
          href="/"
          className="group mr-auto inline-flex min-w-0 items-center leading-none"
          onClick={close}
        >
          {/* The logo asset is a 1536x1024 canvas: the "S" sits at x 237-1181 /
              y 198-989 and the sparkle floats out to x 1415 / y 17. The box below
              is sized to the S alone (so it butts up against "tellarCade" like a
              real cap) and the sparkle is allowed to overhang above and right. */}
          <span className="relative block h-[18px] w-6 shrink-0 origin-left transition-transform group-hover:scale-105">
            <Image
              src="/favicon-logo.webp"
              alt="StellarCade Logo"
              width={35}
              height={23}
              className="absolute -top-[4.5px] -left-[5.4px] block h-[23.3px] w-[35px] max-w-none object-contain"
            />
          </span>
          <span
            className="mt-px text-[15px] leading-none font-bold tracking-[-0.02em] text-foreground"
            style={{ fontFamily: "var(--font-orbitron)" }}
          >
            tellarCade
          </span>
        </Link>

        <div className="flex flex-wrap gap-0.5 max-[720px]:hidden">
          <SectionLinks section={section} close={close} />
        </div>

        <Button asChild variant="brand" size="sm" className="h-auto min-h-11 max-w-full whitespace-normal text-center">
          <Link href="/app">Launch app</Link>
        </Button>

        <button
          type="button"
          className="hidden min-h-11 min-w-11 shrink-0 place-items-center rounded-full border border-[color:var(--glass-border)] bg-transparent text-foreground max-[720px]:grid"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="landing-navigation-sections"
          ref={menuRef}
        >
          <span aria-hidden="true">☰</span>
        </button>
        {/* Use one shared link renderer in each responsive position. Only one group
            is displayed (and in the tab/AX order), so mobile disclosure links come
            after their trigger while desktop links retain their original order. */}
        <div
          id="landing-navigation-sections"
          className={cn(
            "hidden w-full flex-col gap-0.5 border-t border-border pt-2",
            open && "max-[720px]:flex",
          )}
        >
          <SectionLinks section={section} close={close} />
        </div>
      </nav>
    </div>
  );
}
