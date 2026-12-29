"use client";

import * as React from "react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface FaqMonochromeItem {
  question: string;
  answer: string;
  meta?: string;
}

export interface FaqAccordionMonochromeProps {
  items: FaqMonochromeItem[];
  className?: string;
}

/**
 * Existing 21st.dev "FAQ Monochrome" visual pattern with the APG accordion
 * structure: each heading contains its disclosure button, and its answer
 * is a sibling panel. Collapsed panels are hidden rather than merely clipped.
 */
export function FaqAccordionMonochrome({ items, className }: FaqAccordionMonochromeProps) {
  const instanceId = useId();
  const [activeIndex, setActiveIndex] = useState(-1);

  const toggleQuestion = (index: number) => setActiveIndex((prev) => (prev === index ? -1 : index));

  const setCardGlow = (event: React.MouseEvent<HTMLLIElement>) => {
    const target = event.currentTarget;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || target.closest('[data-motion-paused="true"]')) return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--faq-x", `${event.clientX - rect.left}px`);
    target.style.setProperty("--faq-y", `${event.clientY - rect.top}px`);
  };

  const clearCardGlow = (event: React.MouseEvent<HTMLLIElement>) => {
    const target = event.currentTarget;
    target.style.removeProperty("--faq-x");
    target.style.removeProperty("--faq-y");
  };

  return (
    <ul className={cn("min-w-0 space-y-4", className)}>
      {items.map((item, index) => {
        const open = activeIndex === index;
        const panelId = `${instanceId}-panel-${index}`;
        const buttonId = `${instanceId}-trigger-${index}`;
        const questionId = `${instanceId}-question-${index}`;
        const metaId = `${instanceId}-meta-${index}`;

        return (
          <li
            key={item.question}
            // Keep the near-opaque glass surface over the animated mesh.
            className="group @container/faq-card relative min-w-0 overflow-hidden rounded-3xl border border-border bg-[rgba(10,10,10,0.85)] backdrop-blur-xl shadow-[0_36px_140px_-60px_rgba(10,10,10,0.95)]"
            onMouseMove={setCardGlow}
            onMouseLeave={clearCardGlow}
          >
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute inset-0 motion-safe:transition-opacity motion-safe:duration-300",
                // Bound the glow intensity so body and badge text do not lose contrast.
                open ? "opacity-20" : "opacity-0 group-hover:opacity-20",
              )}
              style={{
                background:
                  "radial-gradient(240px circle at var(--faq-x, 50%) var(--faq-y, 50%), var(--accent-glow), transparent 70%)",
              }}
            />

            <h3>
              <button
                type="button"
                id={buttonId}
                aria-controls={panelId}
                aria-expanded={open}
                aria-labelledby={questionId}
                aria-describedby={item.meta ? metaId : undefined}
                onClick={() => toggleQuestion(index)}
                className="relative flex w-full min-w-0 items-start gap-3 rounded-3xl px-4 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[var(--accent)]"
              >
                <span aria-hidden="true" className="relative flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-muted">
                  <svg
                    aria-hidden="true"
                    className={cn(
                      "relative size-5 text-foreground motion-safe:transition-transform motion-safe:duration-300",
                      open && "rotate-45",
                    )}
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M12 5v14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    <path d="M5 12h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>

                <span className="flex min-w-0 flex-1 flex-col gap-3 @md/faq-card:flex-row @md/faq-card:flex-wrap @md/faq-card:items-center @md/faq-card:gap-4">
                  <span id={questionId} className="min-w-0 text-lg font-medium leading-tight text-foreground [overflow-wrap:anywhere] sm:text-xl">{item.question}</span>
                  {item.meta && (
                    <span id={metaId} aria-hidden="true" className="inline-flex w-fit max-w-full items-center rounded-full border border-border px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-muted-foreground [overflow-wrap:anywhere] @md/faq-card:ml-auto">
                      {item.meta}
                    </span>
                  )}
                </span>
              </button>
            </h3>

            {/* Use the full card width on narrow/enlarged layouts; align with
                the question on wider cards. No height cap on readable text. */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!open}
              className="relative min-w-0 px-4 pb-4 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere] @md/faq-card:pl-[3.75rem]"
            >
              <p>{item.answer}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default FaqAccordionMonochrome;
