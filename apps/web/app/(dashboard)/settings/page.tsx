"use client";

import React, { useEffect, useState } from "react";
import { CircleAlert, CheckCircle2, Sliders, Trash2, Volume2 } from "lucide-react";
import { AmbientSoundMixer } from "../../../src/components";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "../../../src/components/ui/dialog";
import {
  clearDashboardSessionContext,
  getTableDensityPreference,
  persistTableDensityPreference,
  type TableDensityPreference,
} from "../../../src/services/global-state-store";

type Feedback = { tone: "success" | "error" | "neutral"; message: string };

function Result({ id, feedback }: { id: string; feedback: Feedback | null }) {
  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={feedback ? "mt-3 flex items-start gap-2 rounded-lg border border-border bg-background/50 p-[12px] text-sm leading-relaxed" : ""}
    >
      {feedback && (
        <>
          {feedback.tone === "error" ? (
            <CircleAlert className="mt-0.5 shrink-0 text-amber-400" size={17} aria-hidden="true" />
          ) : feedback.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 shrink-0 text-primary" size={17} aria-hidden="true" />
          ) : null}
          <span className="min-w-0">{feedback.message}</span>
        </>
      )}
    </div>
  );
}

const DENSITY_OPTIONS = [
  { id: "standard", label: "Standard", description: "More space between rows." },
  { id: "compact", label: "Compact", description: "Less space between rows." },
] as const satisfies ReadonlyArray<{ id: TableDensityPreference; label: string; description: string }>;

export default function SettingsPage() {
  const [tableDensity, setTableDensity] = useState<TableDensityPreference>("standard");
  const [densityFeedback, setDensityFeedback] = useState<Feedback | null>(null);
  const [sessionFeedback, setSessionFeedback] = useState<Feedback | null>(null);
  const [isMixerOpen, setIsMixerOpen] = useState(false);

  useEffect(() => {
    setTableDensity(getTableDensityPreference("dashboard-surfaces"));
  }, []);

  function handleDensityChange(density: TableDensityPreference) {
    if (!persistTableDensityPreference("dashboard-surfaces", density)) {
      setDensityFeedback({
        tone: "error",
        message: "Not saved. Browser storage is unavailable. Your previous selection is unchanged.",
      });
      return;
    }
    setTableDensity(density);
    setDensityFeedback({
      tone: "success",
      message: "Dashboard display preference saved in this browser.",
    });
  }

  function handleClearContext() {
    const result = clearDashboardSessionContext();
    const feedback: Record<typeof result, Feedback> = {
      cleared: { tone: "success", message: "Dashboard context reset in this tab." },
      empty: { tone: "neutral", message: "There was no saved dashboard context in this tab." },
      partial: { tone: "error", message: "Some dashboard context was removed, but the reset could not be fully confirmed. Try again." },
      unavailable: { tone: "error", message: "Reset could not be confirmed. Browser storage is unavailable. Try again." },
    };
    setSessionFeedback(feedback[result]);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-6 [overflow-wrap:anywhere]">
      <header className="min-w-0 rounded-2xl border border-border bg-card/60 p-[16px] sm:p-[24px]">
        <p className="text-sm font-semibold text-primary">Stellar Testnet only</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Browser preferences</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Settings for this browser and tab. These controls do not change server availability, contracts, wallet keys or funds.
        </p>
      </header>

      <section aria-labelledby="display-heading" className="min-w-0 rounded-2xl border border-border bg-card/60 p-[16px] sm:p-[24px]">
        <div className="flex flex-wrap items-start gap-2 text-primary">
          <Sliders size={20} className="shrink-0" aria-hidden="true" />
          <h2 id="display-heading" className="min-w-0 text-lg font-bold text-foreground">Dashboard display</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Choose the row spacing for dashboard tables. The preference is stored in this browser.</p>
        <fieldset className="mt-4 min-w-0 border-0 p-0" aria-describedby="density-result">
          <legend className="mb-2 text-sm font-semibold">Data table row density</legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
            {DENSITY_OPTIONS.map((option) => (
              <label
                key={option.id}
                className={`flex min-h-11 min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-[14px] transition-colors focus-within:ring-2 focus-within:ring-primary ${tableDensity === option.id ? "border-primary bg-primary/10" : "border-border bg-background/50"}`}
              >
                <input type="radio" name="density" value={option.id}
                  checked={tableDensity === option.id}
                  onChange={() => handleDensityChange(option.id)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{option.label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Result id="density-result" feedback={densityFeedback} />
      </section>

      <section aria-labelledby="context-heading" className="min-w-0 rounded-2xl border border-border bg-card/60 p-[16px] sm:p-[24px]">
        <div className="flex flex-wrap items-start gap-2 text-primary">
          <Trash2 size={20} className="shrink-0" aria-hidden="true" />
          <h2 id="context-heading" className="min-w-0 text-lg font-bold text-foreground">This tab</h2>
        </div>
        <h3 className="mt-4 text-sm font-semibold">Reset dashboard context</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Forget whether this tab has visited the dashboard and its last jump location. This does not clear drafts, filters, saved display preferences or other browser data.
        </p>
        <button
          type="button"
          onClick={handleClearContext}
          aria-describedby="context-result"
          className="mt-4 min-h-11 max-w-full rounded-lg border border-border bg-background/60 px-[14px] py-[10px] text-sm font-semibold whitespace-normal text-foreground hover:bg-background focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
          Reset dashboard context
        </button>
        <Result id="context-result" feedback={sessionFeedback} />
      </section>

      <section aria-labelledby="availability-heading" className="min-w-0 rounded-2xl border border-border bg-card/60 p-[16px] sm:p-[24px]">
        <h2 id="availability-heading" className="text-lg font-bold text-foreground">Other preferences</h2>
        <dl className="mt-2 divide-y divide-border">
          <div className="py-4">
            <dt className="text-sm font-semibold">Background verification</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">Not currently configurable here. No automatic verification setting is saved by this page.</dd>
          </div>
          <div className="py-4">
            <dt className="text-sm font-semibold">Sound mixer</dt>
            <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Edit local mixer preferences. These controls are not connected to sound playback.
              <Dialog open={isMixerOpen} onOpenChange={setIsMixerOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="mt-3 inline-flex min-h-11 max-w-full flex-wrap items-center gap-2 rounded-lg border border-border bg-background/60 px-[14px] py-[10px] text-sm font-semibold whitespace-normal hover:bg-background focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    <Volume2 size={17} aria-hidden="true" /> Open Sound Mixer
                  </button>
                </DialogTrigger>
                <DialogContent
                  showCloseButton={false}
                  aria-modal="true"
                  className="block max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[30rem] sm:max-w-[30rem] overflow-y-auto overscroll-contain border-0 bg-transparent p-0 data-[state=open]:animate-none data-[state=closed]:animate-none transition-none"
                >
                  <DialogTitle className="sr-only">Sound mixer</DialogTitle>
                  <DialogDescription className="sr-only">Local mixer preferences only. Sound playback is not connected.</DialogDescription>
                  <AmbientSoundMixer isOpen={isMixerOpen} onClose={() => setIsMixerOpen(false)} onConfigChange={() => { /* Mixer owns its config; its callback does not confirm persistence. */ }} />
                </DialogContent>
              </Dialog>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
