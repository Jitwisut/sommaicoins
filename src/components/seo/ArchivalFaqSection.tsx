import React from "react";
import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/seo";
import { buildFaqJsonLd } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

/**
 * Fine-Press Archival Q&A Block for AEO (Answer Engine Optimization) & Human Collectors.
 * Uses native semantic <details>/<summary> (zero JS overhead, WCAG accessible, always crawlable),
 * styled strictly in the Siam Archival Print aesthetic with optional synchronized FAQPage JSON-LD.
 */
export function ArchivalFaqSection({
  eyebrow = "Archive Reference / คำถามที่พบบ่อย",
  title = "คำถามสำคัญสำหรับนักสะสมและผู้พิจารณาเช่าบูชา",
  subtitle,
  faqs,
  includeSchema = true,
  compact = false,
}: {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  faqs: FaqItem[];
  includeSchema?: boolean;
  compact?: boolean;
}) {
  if (faqs.length === 0) return null;

  return (
    <section
      aria-labelledby="archival-faq-heading"
      className={compact ? "pt-10 border-t border-border" : "bg-ivory py-16 lg:py-20 border-t border-charcoal"}
    >
      {includeSchema && <JsonLd data={buildFaqJsonLd(faqs)} />}

      <div className={compact ? "space-y-6" : "max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10"}>
        <div
          className={
            compact
              ? "pb-4 border-b border-charcoal/30 space-y-1.5"
              : "archival-rule py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end"
          }
        >
          <div className={compact ? "space-y-1" : "lg:col-span-7 space-y-1.5"}>
            <div className="flex items-center gap-2.5">
              <span className="seal-mark" aria-hidden="true" />
              <span className="archival-label text-[11px] text-seal font-medium">
                {eyebrow}
              </span>
            </div>
            <h2
              id="archival-faq-heading"
              className={
                compact
                  ? "font-heritage-th text-2xl font-semibold text-charcoal tracking-tight"
                  : "font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight"
              }
            >
              {title}
            </h2>
          </div>
          {subtitle && (
            <div className={compact ? "" : "lg:col-span-5 lg:text-right"}>
              <p className="text-sm text-secondary leading-relaxed">{subtitle}</p>
            </div>
          )}
        </div>

        <div className={compact ? "divide-y divide-border border-b border-border" : "mt-8 divide-y divide-charcoal/25 border-b-2 border-charcoal"}>
          {faqs.map((item, idx) => (
            <details
              key={item.question}
              open={idx === 0}
              className="group py-5"
            >
              <summary className="flex items-start justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <div className="flex items-baseline gap-3.5 min-w-0">
                  <span className="font-ui-en text-xs text-seal font-medium shrink-0">
                    Q{String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-heritage-th text-base sm:text-lg font-semibold text-charcoal group-hover:text-seal transition-colors leading-snug">
                    {item.question}
                  </h3>
                </div>
                <span
                  aria-hidden="true"
                  className="w-7 h-7 border border-charcoal/40 inline-flex items-center justify-center shrink-0 text-charcoal transition-transform duration-200 group-open:rotate-45 group-open:border-charcoal"
                >
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </summary>
              <div className="pt-3 pl-9 sm:pl-10 pr-2 sm:pr-10">
                <p className="text-sm sm:text-[15px] text-secondary leading-relaxed">
                  {item.answer}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
