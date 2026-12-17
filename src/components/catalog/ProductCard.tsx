"use client";

import React from "react";
import Link, { useLinkStatus } from "next/link";
import { Progress } from "../Progress";
import { FileCheck2, ArrowUpRight } from "lucide-react";
import type { ConditionGrade, ProductStatus } from "@prisma/client";
import {
  formatThb,
  AUTHENTICITY_LABELS,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
} from "@/lib/format";

export interface ProductCardData {
  id: string;
  catalogCode: string;
  showcaseCutoutUrl?: string | null;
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

function Opening() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="lot-opening">
      <Progress>กำลังเปิด…</Progress>
    </span>
  ) : null;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const frontImg =
    product.images.find((i) => i.role === "front") ?? product.images[0];
  const backImg = product.images.find((i) => i.role === "back");

  const isAvailable = product.status === "AVAILABLE" && product.stock > 0;
  const hasCert =
    product.authenticityStatus === "CERTIFIED" &&
    (product.certificates?.length ?? 0) > 0;

  const image = product.showcaseCutoutUrl || frontImg?.url;
  return (
    <article className="lot">
      <Link href={`/items/${product.slug}`} className="lot-link">
        <div className="lot-plate">
          {image ? (
            <img
              className={product.showcaseCutoutUrl ? "cutout" : ""}
              src={image}
              alt={frontImg?.altTh || product.nameTh}
              loading="lazy"
            />
          ) : (
            <span>รอภาพถ่าย</span>
          )}
          {backImg && (
            <img
              className="lot-back"
              src={backImg.url}
              alt="ด้านหลัง"
              loading="lazy"
            />
          )}
          <Opening />
        </div>
        <div className="lot-copy">
          <div className="lot-code">
            <span>{product.catalogCode}</span>
            <span>
              {product.yearBE ? `พ.ศ. ${product.yearBE}` : product.yearCE}
            </span>
          </div>
          <h3>{product.nameTh}</h3>
          <p className="lot-meta">
            {product.category.nameTh} ·{" "}
            {CONDITION_LABELS[product.conditionGrade].th}
          </p>
          <div className="lot-extra">
            <p className="font-editorial italic">{product.nameEn}</p>
            {product.edition && <p>{product.edition}</p>}
            <p>
              {product.eraLabel} ·{" "}
              {AUTHENTICITY_LABELS[product.authenticityStatus] ||
                product.authenticityStatus}
            </p>
          </div>
          {hasCert && (
            <p className="text-xs text-olive">
              <FileCheck2 className="inline" size={14} />{" "}
              {product.certificates![0].issuerName}
            </p>
          )}
          <div className="lot-foot">
            <span>
              <small data-available={isAvailable}>
                {PRODUCT_STATUS_LABELS[product.status]}
              </small>
              <strong>{formatThb(product.priceThb)}</strong>
            </span>
            <span className="lot-arrow">
              <span className="sr-only">ดูรายละเอียด</span>
              <ArrowUpRight size={18} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
