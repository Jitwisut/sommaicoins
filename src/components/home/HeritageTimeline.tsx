"use client";

import React, { useRef } from "react";
import Link from "@/components/NavigationLink";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";

export interface TimelineEntry {
  yearBE: number;
  yearCE: number;
  eraTitle: string;
  headline: string;
  summary: string;
  slug: string;
  catalogCode: string;
  imageUrl: string;
  country: string;
}

export function HeritageTimeline({ entries }: { entries: TimelineEntry[] }) {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollRail = (dir: -1 | 1) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({
      left: dir * 380,
      behavior: "smooth",
    });
  };

  if (!entries.length) return null;

  return (
    <section
      aria-labelledby="heritage-timeline-heading"
      className="bg-beige border-y border-charcoal py-16 lg:py-24"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="archival-rule py-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="seal-mark" aria-hidden="true" />
              <span className="archival-label text-[11px] text-seal font-medium">
                Timeline
              </span>
            </div>
            <h2
              id="heritage-timeline-heading"
              className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight"
            >
              เหรียญและธนบัตรตามยุคสมัย
            </h2>
            <p className="text-sm sm:text-[15px] text-secondary">
              พ.ศ. {entries[0].yearBE} – {entries[entries.length - 1].yearBE}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="เลื่อนเส้นเวลาไปทางซ้าย"
              className="w-11 h-11 bg-ivory border border-charcoal hover:bg-charcoal hover:text-ivory text-charcoal inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="เลื่อนเส้นเวลาไปทางขวา"
              className="w-11 h-11 bg-ivory border border-charcoal hover:bg-charcoal hover:text-ivory text-charcoal inline-flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Calibrated Archival Timeline Strip */}
        <div
          ref={railRef}
          tabIndex={0}
          aria-label="รายการเส้นเวลาประวัติศาสตร์แบบเลื่อนแนวนอน"
          className="archival-scroll mt-10 flex gap-0 overflow-x-auto pb-6 snap-x snap-mandatory border-t-2 border-charcoal"
        >
          {entries.map((entry, idx) => (
            <article
              key={entry.slug}
              className="snap-start shrink-0 w-[300px] sm:w-[355px] bg-ivory border-r border-b border-charcoal/25 first:border-l flex flex-col relative"
            >
              {/* Calibrated Vermilion Ruler Tick at Top Axis */}
              <div className="px-5 pt-4 pb-3 border-b border-border flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-seal" aria-hidden="true" />
                    <span className="font-ui-en text-[11px] uppercase tracking-widest text-muted">
                      C.E. {entry.yearCE} • {entry.country}
                    </span>
                  </div>
                  <p className="font-editorial text-4xl font-medium text-charcoal tabular-nums leading-none mt-1.5">
                    {entry.yearBE}
                    <span className="font-sans text-xs text-muted ml-1.5 font-normal">
                      พ.ศ.
                    </span>
                  </p>
                </div>
                <span className="font-ui-en text-xs text-seal font-medium">
                  #{String(idx + 1).padStart(2, "0")}
                </span>
              </div>

              {/* Frameless Sharp Archival Plate */}
              <div className="aspect-[16/10] bg-beige border-b border-border overflow-hidden">
                <img
                  src={entry.imageUrl}
                  alt={entry.headline}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <p className="font-ui-en text-[11px] text-brass-dark font-medium mb-1">
                  {entry.eraTitle}
                </p>
                <h3 className="font-heritage-th text-base font-semibold text-charcoal leading-snug mb-2">
                  {entry.headline}
                </h3>
                <p className="text-sm text-secondary leading-relaxed line-clamp-3 flex-1">
                  {entry.summary}
                </p>
                <Link
                  href={`/items/${entry.slug}`}
                  className="mt-4 pt-3 border-t border-charcoal/20 inline-flex items-center justify-between text-xs font-medium text-charcoal hover:text-seal transition-colors"
                >
                  <span className="font-ui-en">{entry.catalogCode}</span>
                  <span className="inline-flex items-center gap-1">
                    ชมวัตถุจริง
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
