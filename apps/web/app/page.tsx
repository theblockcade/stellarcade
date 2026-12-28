"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen, CircleAlert, FlaskConical, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingNav } from "./landing/nav";

const REPOSITORY = "https://github.com/theblockcade/stellarcade";
const INCIDENT = `${REPOSITORY}/issues/1890`;

const FAQS = [
  { question: "Is this Mainnet?", answer: "No. StellarCade is pre-1.0 software on Stellar Testnet only. Testnet assets have no real monetary value and network resets can clear test data.", meta: "Network" },
  { question: "Has the protocol been externally audited?", answer: "No external contract audit has been published. A reproducible proof or passing test is not a security audit.", meta: "Security" },
  { question: "Are all services currently available?", answer: "Availability is not verified by this page. Follow the linked backend incident and project documentation for current information.", meta: "Availability" },
  { question: "Where can I inspect the implementation?", answer: "The public repository contains the contracts, API, web application and tests. The architecture page describes the system and its verification approach.", meta: "Developers" },
];

export default function LandingPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <LandingNav />
      <main id="main" className="relative mx-auto max-w-[1120px] px-[16px] pt-10 pb-16 [overflow-wrap:anywhere] sm:px-8">
        <section aria-labelledby="landing-title" className="grid gap-9 border-b border-border pb-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-center lg:gap-12">
          <div className="min-w-0">
            <p className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-sm font-semibold text-primary">
              <FlaskConical size={16} className="shrink-0" aria-hidden="true" />
              Stellar Testnet only · Pre-1.0
            </p>
            <h1 id="landing-title" className="text-[clamp(1.5rem,5.6vw,4.4rem)] leading-[1.08] font-bold tracking-tight text-balance">
              StellarCade
              <span className="mt-3 block text-[0.57em] leading-[1.24] font-medium text-muted-foreground">
                An experimental on-chain arcade.
              </span>
            </h1>
            <p className="mt-6 max-w-[58ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
              Explore the open-source Stellar and Soroban architecture, its verification methods, and its current development limitations. Testnet assets have no real monetary value.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="brand-outline" size="pill" className="h-auto min-h-11 max-w-full whitespace-normal text-center">
                <a href={REPOSITORY}>View source <ArrowUpRight aria-hidden="true" /></a>
              </Button>
              <Button asChild variant="brand-outline" size="pill" className="h-auto min-h-11 max-w-full whitespace-normal text-center">
                <Link href="/about">Architecture</Link>
              </Button>
            </div>
          </div>
          <aside aria-labelledby="disclosure-heading" className="min-w-0 rounded-2xl border border-border bg-card p-[16px] sm:p-7">
            <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
              <ShieldAlert className="shrink-0 text-amber-400" aria-hidden="true" size={22} />
              <h2 id="disclosure-heading" className="min-w-0 text-xl font-semibold">Development status</h2>
            </div>
            <dl className="divide-y divide-border">
              <div className="py-4">
                <dt className="text-sm text-muted-foreground">Network</dt>
                <dd className="mt-1 font-semibold">Testnet only</dd>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">No real-value funds. Test data can reset.</dd>
              </div>
              <div className="py-4">
                <dt className="text-sm text-muted-foreground">Security assessment</dt>
                <dd className="mt-1 font-semibold">No published external audit</dd>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">A passing test or proof is not an audit.</dd>
              </div>
              <div className="py-4">
                <dt className="text-sm text-muted-foreground">Service availability</dt>
                <dd className="mt-1 flex items-start gap-2 font-semibold">
                  <CircleAlert size={17} className="mt-0.5 shrink-0 text-amber-400" aria-hidden="true" />
                  Not live-verified here
                </dd>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Backend health is tracked separately. See the incident for the current state.</dd>
              </div>
            </dl>
            <a href={INCIDENT} className="inline-flex min-h-11 max-w-full items-center gap-2 break-words text-sm font-semibold text-primary underline underline-offset-4">
              Backend incident #1890 <ArrowUpRight aria-hidden="true" size={16} className="shrink-0" />
            </a>
          </aside>
        </section>

        <section id="fairness" aria-labelledby="fairness-heading" className="scroll-mt-4 border-b border-border py-12">
          <p className="text-sm font-semibold text-primary">Verification approach</p>
          <h2 id="fairness-heading" className="mt-2 text-3xl font-bold tracking-tight">Commit, reveal, verify.</h2>
          <p className="mt-3 max-w-[72ch] leading-relaxed text-muted-foreground">
            Commit-reveal is a cryptographic technique for checking whether a revealed value corresponds to an earlier commitment. It does not, by itself, establish that every deployed contract, game or service is fair, secure or operational.
          </p>
          <ol className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              ["Commit", "Record a hash before revealing the underlying value."],
              ["Reveal", "Disclose the input associated with the commitment."],
              ["Verify", "Recompute the hash and compare it with the recorded commitment."],
            ].map(([title, body], index) => (
              <li key={title} className="min-w-0 rounded-xl border border-border bg-card p-[16px]">
                <span className="font-mono text-sm text-primary">0{index + 1}</span>
                <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="platforms" aria-labelledby="platforms-heading" className="scroll-mt-4 border-b border-border py-12">
          <p className="text-sm font-semibold text-primary">Project resources</p>
          <h2 id="platforms-heading" className="mt-2 text-3xl font-bold tracking-tight">Inspect the code.</h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <a href={REPOSITORY} className="group min-w-0 rounded-xl border border-border bg-card p-[16px] hover:border-primary">
              <h3 className="flex flex-wrap items-start justify-between gap-2 text-xl font-semibold">Repository <ArrowUpRight size={18} className="shrink-0" aria-hidden="true" /></h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Read contracts, tests and deployment configuration. Published code is not evidence of a successful live deployment.</p>
            </a>
            <a href="https://developers.stellar.org/docs/networks/index" className="group min-w-0 rounded-xl border border-border bg-card p-[16px] hover:border-primary">
              <h3 className="flex flex-wrap items-start justify-between gap-2 text-xl font-semibold">Stellar network documentation <BookOpen className="shrink-0" size={18} aria-hidden="true" /></h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Understand Testnet funding and resets from the official Stellar documentation.</p>
            </a>
          </div>
        </section>

        <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-4 pt-12">
          <h2 id="faq-heading" className="mb-7 text-3xl font-bold tracking-tight">Common questions</h2>
          <div className="grid gap-3">
            {FAQS.map(({ question, answer }) => (
              <details key={question} className="min-w-0 rounded-xl border border-border bg-card p-[16px]">
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">{question}</summary>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 border-t border-border px-[16px] py-6 text-sm text-muted-foreground sm:px-8">
        <p>StellarCade · Testnet only</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/terms" className="inline-flex min-h-11 items-center underline underline-offset-4">Terms</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">Privacy</Link>
        </div>
      </footer>
    </>
  );
}
