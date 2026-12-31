"use client";

import React, { useState } from "react";
import { MotionConfig } from "framer-motion";
import Link from "next/link";
import {
  Award,
  Bot,
  Gauge,
  ScrollText,
  ShieldCheck,
  Trophy,
  Wallet,
  Zap,
  Dices,
  Coins,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FaqAccordionMonochrome } from "@/components/ui/faq-monochrome";
import { LandingNav } from "./landing/nav";
import { FairnessProofMockup, PrizePoolMockup, QuestMockup } from "./landing/mockups";
import { CinematicFooter } from "@/components/ui/motion-footer";
import { NeonMesh } from "@/components/ui/neon-mesh";

import {
  MotionReveal,
  MotionStaggerContainer,
  MotionStaggerItem,
  MotionCyberCard,
  MotionFloating,
} from "@/components/ui/motion-primitives";

const REPOSITORY = "https://github.com/theblockcade/stellarcade";
const INCIDENT = `${REPOSITORY}/issues/1890`;

const FEATURED_GAMES = [
  { id: "coinflip-duel", icon: <Coins size={30} />, title: "Coinflip Duel", category: "Contract example", desc: "The repository includes a coin-flip contract and test fixtures. The presence of code does not establish a live or secure deployment." },
  { id: "rng-dice", icon: <Dices size={30} />, title: "Verifiable Dice Roll", category: "Contract example", desc: "Dice contract interfaces and verification code are part of the development repository. Availability is not verified here." },
  { id: "prizepool-gauntlet", icon: <Trophy size={30} />, title: "Prize Pool Gauntlet", category: "Experimental design", desc: "Pool-related contract code documents an experimental architecture; no balances, returns or live operation are represented here." },
];

const FEATURES = [
  { icon: <ShieldCheck />, title: "Commit-reveal", body: "Inspect the cryptographic approach and its test coverage. Proofs alone do not establish security." },
  { icon: <Wallet />, title: "Wallet integration", body: "The source includes Stellar wallet integration; the Testnet environment has no real monetary value." },
  { icon: <ScrollText />, title: "Smart contracts", body: "Soroban contract source and test fixtures are publicly available for independent review." },
  { icon: <Zap />, title: "Built for Stellar", body: "The project uses Stellar and Soroban network primitives in its experimental implementation." },
  { icon: <Trophy />, title: "Platform modules", body: "Ranking and tournament modules are part of the codebase; their live availability is not established." },
  { icon: <Award />, title: "Profile & badges", body: "Profile and badge interfaces are represented in the development code." },
  { icon: <Bot />, title: "Telegram & Discord", body: "Messaging integrations are documented in the project; availability is not verified." },
  { icon: <Gauge />, title: "Audit records", body: "Audit-log code and tests are not an external security audit. No external audit has been published." },
];

const FAQS = [
  { question: "Is this Mainnet?", answer: "No. StellarCade is pre-1.0 software on Stellar Testnet only. Testnet assets have no real monetary value and network resets can clear test data.", meta: "Network" },
  { question: "Has the protocol been externally audited?", answer: "No external contract audit has been published. A reproducible proof or passing test is not a security audit.", meta: "Security" },
  { question: "What is commit-reveal?", answer: "Commit-reveal compares a disclosed value against an earlier hash commitment. It does not establish overall security, fairness or availability.", meta: "Verification" },
  { question: "Are all services currently available?", answer: "Availability is not verified by this page. Follow the linked backend incident and documentation for current information.", meta: "Availability" },
  { question: "What wallet does the project integrate with?", answer: "The repository includes Stellar wallet integration, including Freighter. Testnet assets have no real monetary value.", meta: "Wallet" },
  { question: "Where can I inspect the implementation?", answer: "The public repository includes the contracts, API, web application and tests. The architecture page describes the system.", meta: "Developers" },
];

/*
 * Landing-page style vocabulary, previously app/page.module.css.
 *
 * These are shared strings rather than a CSS module so the whole app speaks
 * one language (Tailwind utilities bound to @stellarcade/tokens) instead of
 * two. The non-obvious values are kept verbatim from the CSS they replace:
 *
 *  - GLASS_CARD's near-solid rgba(10,10,10,.85): --bg-card is only ~5% white,
 *    which let the NeonMesh animation bleed straight through every card once
 *    the mesh started running behind all sections.
 *  - The hero's fixed stage height + mask: the mockups are deliberately cut
 *    off and faded instead of pushing the 100vh hero past the fold, and the
 *    max-height queries shrink (then drop) the stage on short viewports.
 */
const GLASS_CARD =
  "min-w-0 rounded-[20px] border border-[color:var(--glass-border)] bg-[rgba(10,10,10,0.85)] backdrop-blur-[16px]";

const EYEBROW =
  "relative inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-[color:var(--glass-border)] bg-card px-3.5 py-1.5 text-xs font-semibold tracking-[0.08em] text-primary uppercase";

const SECTION = "relative min-w-0 scroll-mt-24 border-t border-[color:var(--glass-border)] px-4 py-18 sm:px-6 sm:py-22";
const WRAP = "mx-auto min-w-0 max-w-[1080px]";
const SEC_HEAD = "mx-auto mb-12 max-w-[640px] text-center";
const SEC_TITLE =
  "mt-3.5 text-[clamp(2rem,4vw,3.1rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance";
const SEC_BODY = "mt-4 text-base leading-[1.65] text-muted-foreground";
const STEPS_GRID = "grid gap-8 grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))]";
const MINI_ROW = "flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground";
const MONO = "font-mono text-xs";

function Step({ num, title, children }: { num: string; title: string; children: React.ReactNode }) {
  return (
    <MotionStaggerItem className={`${GLASS_CARD} p-6`}>
      <span className="font-mono text-[13px] font-bold text-primary">{num}</span>
      <h3 className="mt-3 mb-2.5 text-[19px] font-bold tracking-[-0.01em]">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{children}</p>
    </MotionStaggerItem>
  );
}

const VAULT_SPLITS = [
  { icon: <TrendingUp className="size-6 shrink-0" aria-hidden />, title: "Contract architecture", body: "Read the public contract interfaces and tests; deployed parameters have not been verified by this page." },
  { icon: <Trophy className="size-6 shrink-0" aria-hidden />, title: "Pool-related modules", body: "The repository includes experimental pool modules. No live balances or returns are represented." },
  { icon: <Award className="size-6 shrink-0" aria-hidden />, title: "Treasury design", body: "Inspect the related source and development documentation; test assets have no real monetary value." },
];

export default function LandingPage() {
  const [motionPaused, setMotionPaused] = useState(false);
  return (
    <MotionConfig reducedMotion={motionPaused ? "always" : "user"}>
      <div data-motion-paused={motionPaused} className="relative [overflow-wrap:anywhere] data-[motion-paused=true]:[&_*]:!transition-none data-[motion-paused=true]:[&_*]:!animate-none data-[motion-paused=true]:[&_[style*='opacity']]:!opacity-100 data-[motion-paused=true]:[&_[style*='transform']]:!transform-none motion-reduce:[&_*]:!transition-none motion-reduce:[&_*]:!animate-none motion-reduce:[&_[style*='opacity']]:!opacity-100 motion-reduce:[&_[style*='transform']]:!transform-none">
      <a href="#main" className="skip-link">
        Skip to main content
      </a>

      <LandingNav />

      {!motionPaused && <NeonMesh className="pointer-events-none fixed inset-0 h-screen opacity-60" />}

      <main id="main" tabIndex={-1} className="relative min-w-0 overflow-clip focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/60">
        {/* HERO */}
        <section className="relative flex min-h-[calc(100svh-5rem)] flex-col items-center justify-center overflow-hidden px-4 pt-14 text-center sm:px-6 sm:pt-10">
          {/* Top glow */}
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,var(--accent-glow),transparent_70%)]"
            aria-hidden
          />
          {/* Bottom fade — resolves the masked mockups into the next section
              instead of stopping at a hard edge. */}
          <div
            className="pointer-events-none absolute inset-x-0 -bottom-px z-2 h-50 bg-linear-to-b from-transparent to-[color:var(--bg-dark)] to-92%"
            aria-hidden
          />

          <MotionReveal direction="down" duration={0.6}>
            <span className={EYEBROW}>
              <span
                className="size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--accent-glow)]"
                aria-hidden
              />
              Stellar Testnet only · Pre-1.0
            </span>
          </MotionReveal>

          <MotionReveal direction="up" delay={0.1} duration={0.7}>
            <h1 aria-label="StellarCade: the open-source arcade, on-chain" className="relative mt-6 max-w-[15ch] text-[clamp(2rem,7.5vw,5.75rem)] leading-[0.96] font-black tracking-[-0.03em] text-balance">
              The{" "}
              <span className="bg-linear-[120deg,var(--accent),#7dffea] bg-clip-text text-transparent">
                open-source
              </span>{" "}
              arcade, on-chain
            </h1>
          </MotionReveal>

          <MotionReveal direction="up" delay={0.2} duration={0.7}>
            <p className="relative mt-5 max-w-[560px] text-[clamp(1rem,1.6vw,1.15rem)] leading-relaxed text-muted-foreground">
              An experimental, open-source arcade architecture on Stellar and Soroban.
              Explore the code, cryptography and development status.
            </p>
          </MotionReveal>

          <MotionReveal direction="up" delay={0.3} duration={0.6}>
            <div className="relative mt-9 flex flex-wrap justify-center gap-3.5">
              <Button asChild variant="brand" size="pill" className="max-w-full whitespace-normal">
                <a href={REPOSITORY}>View source</a>
              </Button>
              <Button asChild variant="brand-outline" size="pill" className="max-w-full whitespace-normal">
                <Link href="/about">Architecture</Link>
              </Button>
            </div>
          </MotionReveal>

          <div className="relative z-10 mt-4 flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs leading-relaxed text-muted-foreground">
            <span>No real-value funds</span>
            <span>No published external audit</span>
            <a className="min-h-11 inline-flex items-center text-primary underline underline-offset-4" href={INCIDENT}>Backend status</a>
            <button type="button" aria-pressed={motionPaused} onClick={() => setMotionPaused((prev) => !prev)} className="min-h-11 rounded-full border border-border px-3 text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              {motionPaused ? "Resume animations" : "Pause animations"}
            </button>
          </div>
          {/* Floating mockup stage */}
          <div className="relative mt-5 flex w-full max-w-[980px] flex-wrap items-start justify-center gap-5 overflow-hidden pb-12 lg:h-75 lg:[mask-image:linear-gradient(#000_72%,transparent_98%)]">
            <MotionFloating yOffset={8} duration={5} className="transition-transform duration-200">
              <FairnessProofMockup />
            </MotionFloating>
            <MotionFloating
              yOffset={12}
              duration={6}
              className="-translate-y-6 transition-transform duration-200 min-[900px]:-translate-y-10"
            >
              <PrizePoolMockup />
            </MotionFloating>
            <MotionFloating
              yOffset={10}
              duration={5.5}
              className="transition-transform duration-200"
            >
              <QuestMockup />
            </MotionFloating>
          </div>
        </section>

        <section className="relative border-t border-[color:var(--glass-border)] px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-[1080px]">
          <aside aria-labelledby="disclosure-heading" className="relative z-10 w-full rounded-[20px] border border-amber-400/30 bg-black/75 p-4 text-left sm:p-5">
            <h2 id="disclosure-heading" className="text-sm font-semibold tracking-wide text-amber-300">Development status</h2>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div className="min-w-0"><dt className="font-semibold">Testnet only</dt><dd className="mt-1 text-muted-foreground">No real-value funds. Test data can reset.</dd></div>
              <div className="min-w-0"><dt className="font-semibold">No published external audit</dt><dd className="mt-1 text-muted-foreground">Passing tests or proofs are not an audit.</dd></div>
              <div className="min-w-0"><dt className="font-semibold">Not live-verified here</dt><dd className="mt-1 text-muted-foreground">Backend service incident tracked separately.</dd></div>
            </dl>
            <a href={INCIDENT} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">Backend incident #1890</a>
          </aside>
          </div>
        </section>

        {/* NARRATIVE: TRUST CRISIS -> DECOUPLED ENTROPY */}
        <section className={`${SECTION} bg-black/40`}>
          <div className={`${WRAP} grid items-center gap-12 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]`}>
            <MotionReveal direction="left">
              <div className="flex flex-col gap-4">
                <span
                  className={`${EYEBROW} self-start border-rose-500/30 bg-rose-500/8 text-rose-400`}
                >
                  Act I: The Trust Question
                </span>
                <h2 className={`${SEC_TITLE} mt-0 text-left`}>
                  How can a result be independently checked?
                </h2>
                <p className={`${SEC_BODY} mt-0 text-left text-[15px] leading-relaxed`}>
                  An opaque service provides limited independent evidence about its internal
                  calculations. Publishing source and test evidence creates a basis for review,
                  but it does not establish that an operation is secure or available.
                </p>
              </div>
            </MotionReveal>

            <MotionReveal direction="right">
              <div className={`${GLASS_CARD} flex flex-col gap-4 p-8`}>
                <span className={`${EYEBROW} self-start border-primary/30 bg-primary/8`}>
                  Act II: The Cryptographic Approach
                </span>
                <h2 className={`${SEC_TITLE} mt-0 text-left text-[1.9rem]`}>
                  Decoupled on-chain entropy.
                </h2>
                <p className={`${SEC_BODY} mt-0 text-left text-sm leading-relaxed`}>
                  Commit-reveal uses a hash commitment and a later disclosed value. The public
                  repository contains implementations and tests. These are not guarantees of
                  overall fairness, security or service availability.
                </p>
              </div>
            </MotionReveal>
          </div>
        </section>

        {/* GAMES ARENA */}
        <section className={SECTION} id="games">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Games Arena</span>
                <h2 className={SEC_TITLE}>Explore the contract catalogue.</h2>
                <p className={SEC_BODY}>
                  Three examples from the original StellarCade project architecture.
                  These cards describe code, not live offers or verified availability.
                </p>
              </div>
            </MotionReveal>

            <MotionStaggerContainer
              staggerChildren={0.15}
              className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))]"
            >
              {FEATURED_GAMES.map((game) => (
                <MotionStaggerItem key={game.id} className="h-full">
                  <MotionCyberCard
                    className={`${GLASS_CARD} flex h-full flex-col justify-between gap-5 p-8 transition-colors hover:border-primary`}
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <span className="text-primary [&_svg]:size-7.5">{game.icon}</span>
                        <span className="rounded-full bg-primary/12 px-2.5 py-1 text-[11px] font-bold tracking-[0.05em] text-primary uppercase">
                          {game.category}
                        </span>
                      </div>

                      <h3 className="mb-2.5 text-2xl font-bold tracking-[-0.02em]">{game.title}</h3>
                      <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                        {game.desc}
                      </p>

                      <div className="border-t border-[color:var(--glass-border)] pt-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        Testnet / development
                      </div>
                    </div>
                  </MotionCyberCard>
                </MotionStaggerItem>
              ))}
            </MotionStaggerContainer>
          </div>
        </section>

        {/* INTERACTIVE VERIFIER SANDBOX */}
        <section className={SECTION} id="sandbox">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Cryptography</span>
                <h2 className={SEC_TITLE}>Understand the commitment.</h2>
                <p className={SEC_BODY}>
                  A hash commitment is an educational building block. The example below is
                  illustrative only and does not represent a real round or transaction.
                </p>
              </div>
            </MotionReveal>

            <MotionReveal direction="zoom" delay={0.15}>
              <div className={`${GLASS_CARD} grid gap-6 p-5 sm:p-8 grid-cols-[repeat(auto-fit,minmax(min(100%,24rem),1fr))]`}>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-primary uppercase">Illustrative input</p>
                  <p className="mt-4 rounded-xl border border-border bg-background p-4 font-mono text-sm">message</p>
                  <p className="mt-4 text-sm text-muted-foreground">A value is committed before it is revealed.</p>
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-widest text-primary uppercase">Illustrative check</p>
                  <p className="mt-4 rounded-xl border border-border bg-background p-4 font-mono text-sm">SHA-256(value) = recorded commitment?</p>
                  <p className="mt-4 text-sm text-muted-foreground">Comparison checks a commitment, not entire system security.</p>
                </div>
              </div>
            </MotionReveal>
          </div>
        </section>

        {/* FAIRNESS EXPLAINER */}
        <section className={`${SECTION} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/60`} id="fairness" tabIndex={-1} aria-labelledby="fairness-heading">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>How it works</span>
                <h2 id="fairness-heading" className={SEC_TITLE}>Commit, reveal, verify.</h2>
                <p className={SEC_BODY}>
                  Commit-reveal can check whether a disclosed value corresponds to an earlier
                  commitment. It does not, by itself, establish that every system is fair or secure.
                </p>
              </div>
            </MotionReveal>

            <MotionStaggerContainer staggerChildren={0.15} className={STEPS_GRID}>
              <Step num="01" title="Commit">
                Record a hash before revealing the underlying value.
              </Step>
              <Step num="02" title="Reveal">
                Disclose the input associated with that commitment.
              </Step>
              <Step num="03" title="Verify">
                Compare a recomputed hash with the recorded commitment.
              </Step>
            </MotionStaggerContainer>
          </div>
        </section>

        {/* ECONOMICS */}
        <section className={SECTION} id="economics">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Autonomous Economics</span>
                <h2 className={SEC_TITLE}>Inspect the on-chain architecture.</h2>
                <p className={SEC_BODY}>
                  Contract source and development documents describe the intended architecture.
                  No live financial data or returns are represented on this page.
                </p>
              </div>
            </MotionReveal>

            <MotionStaggerContainer
              staggerChildren={0.15}
              className="grid gap-6 grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))]"
            >
              {VAULT_SPLITS.map((item) => (
                <MotionStaggerItem key={item.title} className="h-full">
                  <MotionCyberCard className={`${GLASS_CARD} h-full p-7`}>
                    <div className="mb-3 flex items-center gap-2.5 text-primary">
                      {item.icon}
                      <h3 className="text-2xl font-bold tracking-[-0.02em] text-foreground">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
                  </MotionCyberCard>
                </MotionStaggerItem>
              ))}
            </MotionStaggerContainer>
          </div>
        </section>

        {/* PLATFORMS */}
        <section className={`${SECTION} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/60`} id="platforms" tabIndex={-1} aria-labelledby="platforms-heading">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Platforms</span>
                <h2 id="platforms-heading" className={SEC_TITLE}>Web application and developer resources.</h2>
              </div>
            </MotionReveal>

            <MotionStaggerContainer staggerChildren={0.15} className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,23rem),1fr))]">
              <MotionStaggerItem className="h-full">
                <MotionCyberCard className={`${GLASS_CARD} h-full p-8`}>
                  <h3 className="mb-2.5 text-2xl font-bold tracking-[-0.02em]">Web app</h3>
                  <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
                    The web application is part of the experimental Stellar Testnet implementation.
                  </p>
                  <Button asChild variant="brand-outline" size="sm" className="mb-6">
                    <Link href="/about">View architecture</Link>
                  </Button>
                  <div className="flex flex-col gap-2.5 rounded-[14px] border border-[color:var(--glass-border)] bg-[color:var(--bg-dark)] p-4">
                    <div className={MINI_ROW}>
                      <span>Network</span>
                      <b className="text-foreground">Testnet</b>
                    </div>
                    <div className={MINI_ROW}>
                      <span>Asset value</span>
                      <b className="text-foreground">None</b>
                    </div>
                    <div className={MINI_ROW}>
                      <span>External audit</span>
                      <b className="text-foreground">Not published</b>
                    </div>
                    <div className={MINI_ROW}>
                      <span>Integration</span>
                      <b className="text-foreground">Freighter</b>
                    </div>
                  </div>
                </MotionCyberCard>
              </MotionStaggerItem>

              <MotionStaggerItem className="h-full">
                <MotionCyberCard
                  className={`${GLASS_CARD} h-full bg-[linear-gradient(135deg,rgba(0,255,204,0.08),transparent_60%),rgba(10,10,10,0.85)] p-8`}
                >
                  <h3 className="mb-2.5 text-2xl font-bold tracking-[-0.02em]">Developer SDK</h3>
                  <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
                    Inspect the public SDK source, API, contracts and tests. Published source is
                    not evidence of a successful live deployment.
                  </p>
                  <Button asChild variant="brand" size="sm" className="mb-6">
                    <Link href="/about">View SDK &amp; Architecture</Link>
                  </Button>
                  <div className="flex flex-col gap-2.5 rounded-[14px] border border-[color:var(--glass-border)] bg-[color:var(--bg-dark)] p-4">
                    <div className={MINI_ROW}>
                      <span className={MONO}>Public repository</span>
                    </div>
                    <div className={MINI_ROW}>
                      <span className={MONO}>Source / contracts / tests</span>
                    </div>
                    <div className={MINI_ROW}>
                      <span className={MONO}>Deployment</span>
                      <b className="text-muted-foreground">Not verified</b>
                    </div>
                  </div>
                </MotionCyberCard>
              </MotionStaggerItem>
            </MotionStaggerContainer>
          </div>
        </section>

        {/* BOT */}
        <section className={SECTION} id="bot">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Telegram &amp; Discord</span>
                <h2 className={SEC_TITLE}>Messaging integration architecture.</h2>
                <p className={SEC_BODY}>
                  The project includes messaging integration code. Service availability is not
                  verified by this page.
                </p>
              </div>
            </MotionReveal>

            <MotionStaggerContainer staggerChildren={0.15} className={STEPS_GRID}>
              <Step num="01" title="Identity">
                The repository includes signature-challenge integration.
              </Step>
              <Step num="02" title="Interfaces">
                Messaging handlers form part of the development implementation.
              </Step>
              <Step num="03" title="Evidence">
                Inspect public tests and documentation for the scope and limitations.
              </Step>
            </MotionStaggerContainer>
          </div>
        </section>

        {/* FEATURES */}
        <section className={SECTION} id="features" aria-labelledby="features-heading">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className={SEC_HEAD}>
                <span className={EYEBROW}>Why StellarCade</span>
                <h2 id="features-heading" className={SEC_TITLE}>
                  Explore the StellarCade architecture.
                </h2>
              </div>
            </MotionReveal>

            <MotionStaggerContainer
              staggerChildren={0.08}
              className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))]"
            >
              {FEATURES.map((feature) => (
                <MotionStaggerItem key={feature.title} className={`${GLASS_CARD} px-7 py-8`}>
                  <div className="mb-3 text-primary [&_svg]:size-5">{feature.icon}</div>
                  <h3 className="mb-2.5 text-xl font-bold tracking-[-0.015em]">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
                </MotionStaggerItem>
              ))}
            </MotionStaggerContainer>
          </div>
        </section>

        {/* FAQ */}
        <section className={`${SECTION} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/60`} id="faq" tabIndex={-1} aria-labelledby="faq-heading">
          <div className={WRAP}>
            <MotionReveal direction="up">
              <div className="grid gap-12 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
                <div>
                  <span className={EYEBROW}>Questions</span>
                  <h2 id="faq-heading" className={`${SEC_TITLE} mt-4`}>Frequently asked questions</h2>
                </div>
                <FaqAccordionMonochrome items={FAQS} className="min-w-0" />
              </div>
            </MotionReveal>
          </div>
        </section>
      </main>

      <CinematicFooter motionPaused={motionPaused} />
      </div>
    </MotionConfig>
  );
}
