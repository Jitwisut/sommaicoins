"use client";

import React from "react";
import Link from "next/link";
import { FileCheck2, ArrowUpRight } from "lucide-react";
import type { ConditionGrade, ProductStatus } from "@prisma/client";
import {
  formatThb,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
} from "@/lib/format";

export interface ProductCardData {
  id: string;
  catalogCode: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  yearBE: number | null;
  yearCE: number | null;
  eraLabel: string;
  edition: string | null;
  conditionGrade: ConditionGrade;
  priceThb: number;
  stock: number;
  status: ProductStatus;
  authenticityStatus: string;
  category: {
    slug: string;
    nameTh: string;
  };
  images: Array<{
    url: string;
    role: string;
    altTh: string;
  }>;
  certificates?: Array<{ id: string; issuerName: string }>;
}

/**
 * Printed Auction Lot Sheet — replaces generic rounded AI e-commerce cards.
 * Sharp architectural rules, monospace catalog folio header, unobstructed photography,
 * and structured archival spec ledger.
 */
export function ProductCard({ product }: { product: ProductCardData }) {
  const frontImg =
    product.images.find((i) => i.role === "front") ?? product.images[0];
  const backImg = product.images.find((i) => i.role === "back");

  const isAvailable = product.status === "AVAILABLE" && product.stock > 0;
  const hasCert =
    product.authenticityStatus === "CERTIFIED" &&
    (product.certificates?.length ?? 0) > 0;

  return (
    <article className="group flex flex-col bg-surface border-t-2 border-charcoal border-x border-b border-x-border border-b-border hover:border-x-charcoal hover:border-b-charcoal transition-colors">
      {/* Printed Lot Header Strip (Zero floating badges over the photo!) */}
      <div className="px-4 py-2.5 border-b border-border flex items-center justify-between gap-2 bg-ivory/70">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 shrink-0 ${
              isAvailable ? "bg-seal" : "bg-stone"
            }`}
          />
          <span className="font-ui-en text-[11px] font-medium text-charcoal tracking-wider truncate">
            {product.catalogCode}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] text-muted">{product.category.nameTh}</span>
        </div>
      </div>

      {/* Unobstructed Photographic Plate — Front-to-Back Crossfade on Hover */}
      <div className="relative aspect-[4/3] bg-beige overflow-hidden border-b border-border">
        <Link
          href={`/items/${product.slug}`}
          className="block w-full h-full relative"
          aria-label={`ดูรายละเอียด ${product.nameTh}`}
        >
          {frontImg && (
            <img
              src={frontImg.url}
              alt={frontImg.altTh || product.nameTh}
              loading="lazy"
              className={`w-full h-full object-cover transition-all duration-500 ${
                backImg
                  ? "group-hover:opacity-0"
                  : "group-hover:scale-[1.03]"
              }`}
            />
          )}
          {backImg && (
            <img
              src={backImg.url}
              alt={`${product.nameTh} — ด้านหลัง`}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        {!isAvailable && (
          <div className="absolute top-3 left-3 bg-charcoal text-ivory font-ui-en text-[11px] uppercase tracking-wider px-2.5 py-1">
            {PRODUCT_STATUS_LABELS[product.status]}
          </div>
        )}
      </div>

      {/* Archival Lot Ledger Body */}
      <div className="p-5 flex-1 flex flex-col">
        <Link href={`/items/${product.slug}`} className="group/title">
          <h3 className="font-heritage-th text-[17px] font-semibold text-charcoal leading-snug group-hover/title:text-seal transition-colors line-clamp-2">
            {product.nameTh}
          </h3>
        </Link>

        <dl className="mt-3.5 mb-4 pt-3 border-t border-border space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <dt className="text-muted shrink-0">ปีที่สร้าง</dt>
            <dd className="font-ui-en text-right font-medium text-charcoal">
              {product.yearBE ? `พ.ศ. ${product.yearBE}` : ""}
              {product.yearBE && product.yearCE ? " / " : ""}
              {product.yearCE ? `${product.yearCE}` : ""}
            </dd>
          </div>
          {product.edition && (
            <div className="flex justify-between gap-2">
              <dt className="text-muted shrink-0">รุ่น / แบบ</dt>
              <dd className="text-right text-secondary truncate max-w-[185px]" title={product.edition}>
                {product.edition}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <dt className="text-muted shrink-0">สภาพ</dt>
            <dd className="text-right text-secondary">
              {CONDITION_LABELS[product.conditionGrade].th}
            </dd>
          </div>
        </dl>

        {hasCert && (
          <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-olive font-medium">
            <FileCheck2 className="w-3.5 h-3.5 text-seal" aria-hidden="true" />
            ใบรับรองจริง ({product.certificates![0].issuerName})
          </div>
        )}

        {/* Ledger Footer: Price + Crisp Ink Action */}
        <div className="mt-auto pt-4 border-t border-charcoal/20 flex items-end justify-between gap-2">
          <div>
            <p className="font-ui-en text-[10px] uppercase tracking-widest text-muted">
              ราคา
            </p>
            <p className="font-ui-en text-xl font-medium text-charcoal tabular-nums">
              {formatThb(product.priceThb)}
            </p>
          </div>
          <Link
            href={`/items/${product.slug}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-charcoal text-xs font-medium text-charcoal hover:bg-charcoal hover:text-ivory transition-colors"
          >
            <span>ดูรายละเอียด</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
