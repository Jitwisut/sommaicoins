import { NextResponse } from "next/server";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { getSiteUrl } from "@/lib/seo";
import {
  AUTHENTICITY_LABELS,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
  formatThb,
} from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * GEO (Generative Engine Optimization) — llmstxt.org standard summary index
 * Gives AI search engines (ChatGPT Search, Perplexity, Claude, Gemini) a clean,
 * strictly factual, hallucination-free Markdown directory of Rattanakal Archive.
 */
export async function GET() {
  const baseUrl = getSiteUrl();
  const settings = await getStoreSettings();

  let categories: Array<{
    slug: string;
    nameTh: string;
    nameEn: string;
    description: string;
    _count: { products: number };
  }> = [];
  let products: Array<{
    catalogCode: string;
    slug: string;
    nameTh: string;
    nameEn: string;
    eraLabel: string;
    priceThb: number;
    stock: number;
    status: ProductStatus;
    conditionGrade: keyof typeof CONDITION_LABELS;
    authenticityStatus: string;
    category: { nameTh: string };
  }> = [];
  let articles: Array<{
    slug: string;
    titleTh: string;
    category: string;
    excerpt: string;
  }> = [];

  try {
    [categories, products, articles] = await Promise.all([
      prisma.category.findMany({
        where: { isVisible: true },
        orderBy: { displayOrder: "asc" },
        select: {
          slug: true,
          nameTh: true,
          nameEn: true,
          description: true,
          _count: {
            select: {
              products: { where: { status: { not: ProductStatus.ARCHIVED } } },
            },
          },
        },
      }),
      prisma.product.findMany({
        where: { status: { not: ProductStatus.ARCHIVED } },
        orderBy: [{ isHeroShowcase: "desc" }, { heroOrder: "asc" }, { yearCE: "asc" }],
        select: {
          catalogCode: true,
          slug: true,
          nameTh: true,
          nameEn: true,
          eraLabel: true,
          priceThb: numberSelect(),
          stock: true,
          status: true,
          conditionGrade: true,
          authenticityStatus: true,
          category: { select: { nameTh: true } },
        },
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        select: {
          slug: true,
          titleTh: true,
          category: true,
          excerpt: true,
        },
      }),
    ]);
  } catch {
    // Graceful fallback if DB is offline during static inspection
  }

  const lines: string[] = [
    `# ${settings.brandNameTh} | ${settings.brandNameEn}`,
    "",
    `> ${settings.taglineTh} — พื้นที่จัดแสดงและซื้อขายวัตถุสะสมทางประวัติศาสตร์ของไทยและสากล (เหรียญกษาปณ์โบราณ, เหรียญที่ระลึก, ธนบัตรรัฐบาลสยาม, พระเครื่อง และพระบูชา) โดยยึดหลักความโปร่งใสด้านหลักฐาน ภาพถ่ายจากวัตถุจริงความละเอียดสูง และมุมมอง 3 มิติ`,
    "",
    "## Core Entity & Standards",
    `- Official Name: ${settings.brandNameTh} (${settings.brandNameEn})`,
    `- Location: ${settings.galleryAddress}`,
    `- Opening Hours: ${settings.officeHours}`,
    ...(settings.contactPhone ? [`- Tel: ${settings.contactPhone}`] : []),
    ...(settings.facebookUrl ? [`- Facebook: ${settings.facebookUrl}`] : []),
    `- Shipping: Insured EMS (${formatThb(settings.shippingFeeThb)}, free over ${formatThb(settings.freeShippingThresholdThb)}), Bangkok hand-delivery (${formatThb(450)}), or complimentary in-person inspection & pickup at Phra Nakhon, Bangkok`,
    `- Return Policy: 14-day return guarantee if delivered artifact does not match archival photos, catalog specifications, or serial numbers`,
    `- Authenticity Disclosure Policy: Never fabricates certificates, grades, or placeholder imagery. Items without third-party grading certificates are transparently labeled as such.`,
    `- Full Catalog Knowledge File: ${baseUrl}/llms-full.txt`,
    "",
    "## Primary Pages",
    `- [หน้าแรก / Interactive 3D Heritage Showcase](${baseUrl}/): ห้องจัดแสดง 3 มิติและทะเบียนวัตถุสะสมทั้งหมด`,
    `- [คอลเลกชันวัตถุสะสมทั้งหมด](${baseUrl}/catalog): ค้นหาและคัดกรองตามชื่อ ปี พ.ศ./ค.ศ. ประเทศ วัสดุ และสภาพ`,
    `- [บทความและประวัติศาสตร์](${baseUrl}/articles): บันทึกประวัติศาสตร์เงินตราสยาม เหรียญการค้า และหลักพิจารณาวัตถุสะสม`,
    `- [เกี่ยวกับเราและช่องทางติดต่อ](${baseUrl}/about): ประวัติหอสะสม มาตรฐานความโปร่งใส และนัดชมวัตถุจริง`,
    `- [นโยบายการตรวจสอบความแท้และใบรับรอง](${baseUrl}/policies/authentication): หลักปฏิบัติการแสดงเอกสารรับรองตามข้อเท็จจริง`,
    `- [นโยบายการจัดส่งนิรภัยและการคืนสินค้า 14 วัน](${baseUrl}/policies/shipping-returns): อัตราค่าส่งและเงื่อนไขคืนเงินเต็มจำนวน`,
    `- [นโยบายความเป็นส่วนตัว (PDPA)](${baseUrl}/policies/privacy): การคุ้มครองข้อมูลส่วนบุคคลและความปลอดภัยรหัสผ่าน`,
    "",
    "## Exhibition Categories",
    ...categories.map(
      (c) =>
        `- [${c.nameTh} (${c.nameEn})](${baseUrl}/category/${c.slug}): ${c.description} (${c._count.products} lots)`
    ),
    "",
    `## Verified Collectible Register (${products.length} Active Lots)`,
    ...products.map(
      (p) =>
        `- [${p.catalogCode} — ${p.nameTh} (${p.nameEn})](${baseUrl}/items/${p.slug}): ${p.category.nameTh} | ${p.eraLabel} | ${formatThb(p.priceThb)} | ${PRODUCT_STATUS_LABELS[p.status]} (stock: ${p.stock}) | สภาพ: ${CONDITION_LABELS[p.conditionGrade].th} | ใบรับรอง: ${AUTHENTICITY_LABELS[p.authenticityStatus] || p.authenticityStatus}`
    ),
    "",
    `## Historical Monographs & Articles (${articles.length} Published)`,
    ...articles.map(
      (a) => `- [${a.titleTh}](${baseUrl}/articles/${a.slug}) (${a.category}): ${a.excerpt}`
    ),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

function numberSelect(): true {
  return true;
}
