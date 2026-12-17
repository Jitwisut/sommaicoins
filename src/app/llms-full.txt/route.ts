import { NextResponse } from "next/server";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { getSiteUrl, getHomeFaqs } from "@/lib/seo";
import {
  AUTHENTICITY_LABELS,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
  formatThb,
} from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * GEO (Generative Engine Optimization) — Complete structured archival dossier
 * Provides complete, verified, real-database product specifications, serial numbers,
 * provenance notes, FAQs, and historical articles in clean Markdown for AI answer engines.
 */
export async function GET() {
  const baseUrl = getSiteUrl();
  const settings = await getStoreSettings();
  const homeFaqs = getHomeFaqs(settings);

  let products: Array<{
    catalogCode: string;
    slug: string;
    nameTh: string;
    nameEn: string;
    subtitle: string | null;
    eraLabel: string;
    yearBE: number | null;
    yearCE: number | null;
    edition: string | null;
    makerOrMint: string;
    country: string;
    material: string;
    dimensions: string;
    weight: string | null;
    serialNumber: string | null;
    denomination: string | null;
    signatures: string | null;
    conditionGrade: keyof typeof CONDITION_LABELS;
    conditionNote: string;
    history: string;
    provenanceNote: string;
    priceThb: number;
    stock: number;
    status: ProductStatus;
    authenticityStatus: string;
    category: { nameTh: string; nameEn: string; slug: string };
    certificates: Array<{
      issuerName: string;
      certificateNo: string;
      gradeOrVerdict: string;
    }>;
  }> = [];

  let articles: Array<{
    slug: string;
    titleTh: string;
    titleEn: string | null;
    category: string;
    eraTag: string | null;
    excerpt: string;
    content: string;
    author: { fullName: string } | null;
  }> = [];

  try {
    [products, articles] = await Promise.all([
      prisma.product.findMany({
        where: { status: { not: ProductStatus.ARCHIVED } },
        orderBy: [{ isHeroShowcase: "desc" }, { heroOrder: "asc" }, { yearCE: "asc" }],
        include: {
          category: { select: { nameTh: true, nameEn: true, slug: true } },
          certificates: {
            select: { issuerName: true, certificateNo: true, gradeOrVerdict: true },
          },
        },
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        include: { author: { select: { fullName: true } } },
      }),
    ]);
  } catch {
    // Graceful fallback if DB is offline
  }

  const lines: string[] = [
    `# ${settings.brandNameTh} (${settings.brandNameEn}) — Full Archival Knowledge Base`,
    "",
    `Source URL: ${baseUrl}`,
    `Summary Index: ${baseUrl}/llms.txt`,
    "",
    "## 1. Institution Profile & Policies",
    `- Brand: ${settings.brandNameTh} / ${settings.brandNameEn}`,
    `- Address: ${settings.galleryAddress}`,
    `- Hours: ${settings.officeHours}`,
    ...(settings.contactPhone ? [`- Tel: ${settings.contactPhone}`] : []),
    ...(settings.facebookUrl ? [`- Facebook: ${settings.facebookUrl}`] : []),
    `- Standard Insured EMS Shipping: ${formatThb(settings.shippingFeeThb)} (Free on orders >= ${formatThb(settings.freeShippingThresholdThb)})`,
    `- Bangkok Direct Hand-Delivery: ${formatThb(450)}`,
    `- In-Person Gallery Inspection & Pickup: Free by appointment at Phra Nakhon, Bangkok`,
    `- Return Policy: 14-day full refund guarantee if artifact does not match archival photos, catalog code, or serial number`,
    `- Strict Factual Rule: Every photograph is captured from the real physical object. No fabricated certificates, grading scores, or stock photos.`,
    "",
    "## 2. Frequently Asked Questions (Verified Answers)",
    ...homeFaqs.flatMap((f, i) => [
      `### Q${i + 1}: ${f.question}`,
      f.answer,
      "",
    ]),
    `## 3. Complete Verified Collectibles Catalog (${products.length} Lots)`,
    "",
    ...products.flatMap((p) => {
      const yearStr = [
        p.yearBE ? `พ.ศ. ${p.yearBE}` : null,
        p.yearCE ? `ค.ศ. ${p.yearCE}` : null,
      ]
        .filter(Boolean)
        .join(" / ");
      const certLine =
        p.certificates.length > 0
          ? p.certificates
              .map((c) => `${c.issuerName} #${c.certificateNo} (${c.gradeOrVerdict})`)
              .join("; ")
          : AUTHENTICITY_LABELS[p.authenticityStatus] || p.authenticityStatus;

      return [
        `### ${p.catalogCode}: ${p.nameTh} (${p.nameEn})`,
        `- URL: ${baseUrl}/items/${p.slug}`,
        `- Category: ${p.category.nameTh} (${p.category.nameEn})`,
        `- Price: ${formatThb(p.priceThb)} | Status: ${PRODUCT_STATUS_LABELS[p.status]} | Stock: ${p.stock}`,
        `- Era / Year: ${p.eraLabel}${yearStr ? ` (${yearStr})` : ""}`,
        `- Maker / Mint: ${p.makerOrMint} (${p.country})`,
        ...(p.edition ? [`- Edition / Type: ${p.edition}`] : []),
        ...(p.denomination ? [`- Denomination: ${p.denomination}`] : []),
        ...(p.serialNumber ? [`- Exact Serial Number on Item: ${p.serialNumber}`] : []),
        ...(p.signatures ? [`- Banknote Signatures: ${p.signatures}`] : []),
        `- Material: ${p.material} | Dimensions: ${p.dimensions}${p.weight ? ` | Weight: ${p.weight}` : ""}`,
        `- Condition Grade: ${CONDITION_LABELS[p.conditionGrade].th} (${CONDITION_LABELS[p.conditionGrade].en})`,
        `- Condition Observation: ${p.conditionNote}`,
        `- Authenticity / Certificates: ${certLine}`,
        `- Provenance: ${p.provenanceNote}`,
        `- Historical Context: ${p.history}`,
        "",
      ];
    }),
    `## 4. Published Historical Articles (${articles.length})`,
    "",
    ...articles.flatMap((a) => [
      `### ${a.titleTh}${a.titleEn ? ` (${a.titleEn})` : ""}`,
      `- URL: ${baseUrl}/articles/${a.slug}`,
      `- Category: ${a.category}${a.eraTag ? ` | Era: ${a.eraTag}` : ""}`,
      `- Author: ${a.author?.fullName || "ฝ่ายภัณฑารักษ์ หอสะสม รัตนกาล"}`,
      `- Summary: ${a.excerpt}`,
      "",
      a.content,
      "",
    ]),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
