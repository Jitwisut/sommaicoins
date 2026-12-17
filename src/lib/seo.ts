import { siteOrigin } from "./deployment.mjs";
import type { Metadata } from "next";
import type { ConditionGrade, ProductStatus } from "@prisma/client";
import type { StoreSettingsMap } from "@/lib/settings";
import {
  AUTHENTICITY_LABELS,
  CONDITION_LABELS,
  formatThb,
} from "@/lib/format";

export const DEFAULT_OG_IMAGE =
  "/assets/items/qing-xuantong-3-silver-dollar-1911/01_front_hi.webp";

export const NOINDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: {
    index: false,
    follow: false,
    noimageindex: true,
  },
};

export interface FaqItem {
  question: string;
  answer: string;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function getSiteUrl(): string {
  const raw = siteOrigin(process.env.NEXT_PUBLIC_SITE_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL) || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = getSiteUrl();
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalized}`;
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function buildCanonicalMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  keywords,
}: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
  keywords?: string[];
}): Metadata {
  const canonical = absoluteUrl(path);
  const ogImage = absoluteUrl(image);

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical,
      languages: {
        "th-TH": canonical,
      },
      types: {
        "text/plain": [
          { url: absoluteUrl("/llms.txt"), title: "Rattanakal Archive LLMs.txt" },
        ],
      },
    },
    openGraph: {
      type,
      locale: "th_TH",
      siteName: "หอสะสม รัตนกาล | Rattanakal Archive",
      title,
      description,
      url: canonical,
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export function buildOrganizationGraph(settings: StoreSettingsMap) {
  const siteUrl = getSiteUrl();
  const orgId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const returnPolicyId = `${siteUrl}/#return-policy`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "AntiqueStore"],
        "@id": orgId,
        name: settings.brandNameTh,
        alternateName: [settings.brandNameEn, "Rattanakal Archive Bangkok"],
        url: siteUrl,
        image: absoluteUrl(DEFAULT_OG_IMAGE),
        logo: absoluteUrl(DEFAULT_OG_IMAGE),
        description:
          "หอจัดแสดงและซื้อขายพระเครื่อง พระบูชา เหรียญกษาปณ์โบราณ เหรียญที่ระลึก และธนบัตรรัฐบาลสยาม บนหลักความโปร่งใส ภาพถ่ายจริงความละเอียดสูง และมุมมอง 3 มิติ",
        telephone: settings.contactPhone || undefined,
        sameAs: settings.facebookUrl ? [settings.facebookUrl] : undefined,
        priceRange: "฿฿–฿฿฿",
        currenciesAccepted: "THB",

        areaServed: {
          "@type": "Country",
          name: "Thailand",
        },
        address: {
          "@type": "PostalAddress",
          streetAddress: settings.galleryAddress,
          addressLocality: "เขตพระนคร",
          addressRegion: "กรุงเทพมหานคร",
          postalCode: "10200",
          addressCountry: "TH",
        },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: [
              "Tuesday",
              "Wednesday",
              "Thursday",
              "Friday",
              "Saturday",
              "Sunday",
            ],
            opens: "10:00",
            closes: "18:00",
          },
        ],
        knowsAbout: [
          "เหรียญกษาปณ์โบราณ",
          "เหรียญเงินการค้าเอเชียและยุโรป",
          "ธนบัตรรัฐบาลสยาม",
          "เหรียญที่ระลึกในหลวงรัชกาลที่ 9",
          "พระเครื่องและพระบูชาไทย",
          "การพิจารณาสภาพวัตถุสะสมและหลักฐานที่มา",
          "Thai Numismatics and Historical Banknotes",
        ],
        hasMerchantReturnPolicy: {
          "@id": returnPolicyId,
        },
      },
      {
        "@type": "MerchantReturnPolicy",
        "@id": returnPolicyId,
        name: "นโยบายคืนสินค้าภายใน 14 วัน หอสะสม รัตนกาล",
        applicableCountry: "TH",
        returnPolicyCategory:
          "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 14,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/FreeReturn",
        url: `${siteUrl}/policies/shipping-returns`,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: siteUrl,
        name: `${settings.brandNameTh} | ${settings.brandNameEn}`,
        alternateName: settings.brandNameEn,
        inLanguage: ["th-TH", "en"],
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${siteUrl}/catalog?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(crumbs: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildCollectionJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: Array<{
    nameTh: string;
    slug: string;
    priceThb: number;
    catalogCode: string;
    imageUrl?: string | null;
  }>;
}) {
  const siteUrl = getSiteUrl();
  const pageUrl = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    url: pageUrl,
    name,
    description,
    inLanguage: "th-TH",
    isPartOf: { "@id": `${siteUrl}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${siteUrl}/items/${item.slug}`,
        name: `${item.catalogCode} — ${item.nameTh}`,
        ...(item.imageUrl ? { image: absoluteUrl(item.imageUrl) } : {}),
      })),
    },
  };
}

export function getHomeFaqs(settings: StoreSettingsMap): FaqItem[] {
  return [
    {
      question: "หอสะสม รัตนกาล ตรวจสอบความแท้และแสดงข้อมูลใบรับรองอย่างไร?",
      answer:
        "วัตถุสะสมทุกชิ้นถ่ายภาพความละเอียดสูงจากวัตถุจริงครบด้านหน้า ด้านหลัง และมุมรายละเอียดโดยไม่ตกแต่งลบร่องรอย หอสะสมจะแสดงข้อมูลใบรับรองเฉพาะรายการที่มีเอกสารจริงจากสถาบันหรือสมาคมที่เชื่อถือได้ (เช่น NGC, PCGS, PMG) ส่วนรายการที่ยังไม่มีใบรับรองภายนอกจะระบุสถานะตามข้อเท็จจริงอย่างตรงไปตรงมาโดยไม่สร้างเอกสารเทียม",
    },
    {
      question: "การจัดส่งนิรภัยคิดค่าบริการเท่าไร และมีประกันภัยพัสดุหรือไม่?",
      answer: `หอสะสมให้บริการ 3 รูปแบบ ได้แก่ (1) พัสดุด่วน EMS นิรภัยพร้อมประกันภัย ค่าจัดส่ง ${formatThb(settings.shippingFeeThb)} และส่งฟรีเมื่อยอดสั่งซื้อครบ ${formatThb(settings.freeShippingThresholdThb)} (2) พนักงานนำส่งเฉพาะเขตกรุงเทพฯ และปริมณฑล ${formatThb(450)} และ (3) นัดรับมอบและตรวจชมวัตถุจริงด้วยตนเอง ณ หอสะสม รัตนกาล เขตพระนคร โดยไม่มีค่าใช้จ่าย`,
    },
    {
      question: "หากได้รับวัตถุสะสมแล้วไม่ตรงตามภาพถ่ายหรือทะเบียน สามารถคืนสินค้าได้หรือไม่?",
      answer:
        "ได้ครับ หอสะสมรับประกันว่าวัตถุที่ส่งมอบคือชิ้นเดียวกับภาพถ่ายและหมายเลขทะเบียนบนเว็บไซต์ หากพบว่าสภาพ หมายเลข หรือรายละเอียดไม่ตรงตามบันทึก สามารถแจ้งคืนสินค้าได้ภายใน 14 วันนับจากวันที่ได้รับพัสดุ โดยวัตถุต้องคงสภาพเดิมในตลับหรือซองปลอดกรด และจะคืนเงินเต็มจำนวนภายใน 3–5 วันทำการหลังตรวจรับคืน",
    },
    {
      question: "สนใจสินค้า ต้องติดต่ออย่างไร?",
      answer: "แจ้งรหัสที่อยู่ข้างภาพหรือส่งลิงก์หน้าสินค้าให้ร้านผ่านทาง Facebook หรือโทรสอบถาม เพื่อเช็กสถานะและนัดรับสินค้าโดยตรง",
    },
  ];
}

export interface ProductSeoInput {
  slug: string;
  catalogCode: string;
  nameTh: string;
  nameEn: string;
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
  conditionGrade: ConditionGrade;
  conditionNote: string;
  history: string;
  provenanceNote: string;
  priceThb: number;
  stock: number;
  status: ProductStatus;
  authenticityStatus: string;
  category: {
    slug: string;
    nameTh: string;
    nameEn: string;
  };
  images: Array<{
    url: string;
    highResUrl: string;
    altTh: string;
  }>;
  certificates: Array<{
    issuerName: string;
    certificateNo: string;
    gradeOrVerdict: string;
  }>;
}

export function buildProductFaqs(
  product: ProductSeoInput,
  settings: StoreSettingsMap
): FaqItem[] {
  const yearText = [
    product.yearBE ? `พ.ศ. ${product.yearBE}` : null,
    product.yearCE ? `ค.ศ. ${product.yearCE}` : null,
  ]
    .filter(Boolean)
    .join(" / ");

  const certAnswer =
    product.certificates.length > 0
      ? `รายการนี้มีเอกสารใบรับรองจริงแนบในระบบ ได้แก่ ${product.certificates
          .map((c) => `${c.issuerName} เลขที่ ${c.certificateNo} (${c.gradeOrVerdict})`)
          .join(", ")} และเปิดให้ตรวจสอบภาพถ่ายความละเอียดสูงทุกมุม`
      : `สถานะปัจจุบันคือ "${AUTHENTICITY_LABELS[product.authenticityStatus] || product.authenticityStatus}" หอสะสมแสดงสถานะตามข้อเท็จจริงโดยไม่สร้างใบรับรองเทียม พร้อมบันทึกภาพถ่ายจริงความละเอียดสูงครบทุกมุมและรับประกันความตรงตามภาพถ่าย คืนสินค้าได้ภายใน 14 วัน`;

  const physicalParts = [
    `วัสดุ: ${product.material}`,
    `ขนาด: ${product.dimensions}`,
    product.weight ? `น้ำหนัก: ${product.weight}` : null,
    product.serialNumber ? `หมายเลขกำกับบนฉบับจริง: ${product.serialNumber}` : null,
    `ระดับสภาพ: ${CONDITION_LABELS[product.conditionGrade].th}`,
  ].filter(Boolean);

  const isFreeShipping = product.priceThb >= settings.freeShippingThresholdThb;

  return [
    {
      question: `${product.nameTh} (${product.catalogCode}) มีข้อมูลทางกายภาพและสภาพจริงอย่างไร?`,
      answer: `${physicalParts.join(" • ")} — หมายเหตุสภาพวัตถุจริง: ${product.conditionNote}`,
    },
    {
      question: `${product.nameTh} สร้างขึ้นในยุคสมัยใดและผลิตโดยที่ใด?`,
      answer: `ยุคสมัย ${product.eraLabel}${yearText ? ` (${yearText})` : ""} ผลิต/ออกใช้โดย ${product.makerOrMint} (${product.country})${product.edition ? ` รุ่น/แบบ: ${product.edition}` : ""} — แหล่งที่มา: ${product.provenanceNote}`,
    },
    {
      question: `วัตถุทะเบียน ${product.catalogCode} มีใบรับรองความแท้แนบหรือไม่?`,
      answer: certAnswer,
    },
    {
      question: `การจัดส่งนิรภัยและการรับประกันสำหรับ ${product.nameTh} เป็นอย่างไร?`,
      answer: `ราคาสะสม ${formatThb(product.priceThb)} ${
        isFreeShipping
          ? `ได้รับสิทธิ์จัดส่งด่วน EMS นิรภัยพร้อมประกันภัยฟรี (ยอดครบ ${formatThb(settings.freeShippingThresholdThb)})`
          : `ค่าจัดส่งด่วน EMS นิรภัยพร้อมประกันภัย ${formatThb(settings.shippingFeeThb)} (ส่งฟรีเมื่อยอดรวมครบ ${formatThb(settings.freeShippingThresholdThb)})`
      } หรือเลือกรับมอบด้วยตนเองที่หอสะสม รัตนกาล เขตพระนคร พร้อมสิทธิ์คืนสินค้าภายใน 14 วันหากสภาพไม่ตรงตามภาพถ่าย`,
    },
  ];
}

export function buildProductGraphJsonLd(
  product: ProductSeoInput,
  settings: StoreSettingsMap,
  faqs: FaqItem[]
) {
  const siteUrl = getSiteUrl();
  const itemUrl = `${siteUrl}/items/${product.slug}`;
  const isAvailable = product.status === "AVAILABLE" && product.stock > 0;
  const shippingCost =
    product.priceThb >= settings.freeShippingThresholdThb
      ? 0
      : settings.shippingFeeThb;

  const additionalProperty: Array<{
    "@type": "PropertyValue";
    name: string;
    value: string;
  }> = [
    { "@type": "PropertyValue", name: "รหัสทะเบียน (Catalog Code)", value: product.catalogCode },
    { "@type": "PropertyValue", name: "ยุคสมัย", value: product.eraLabel },
    { "@type": "PropertyValue", name: "ผู้ผลิต / โรงกษาปณ์", value: product.makerOrMint },
    { "@type": "PropertyValue", name: "ประเทศ", value: product.country },
    { "@type": "PropertyValue", name: "วัสดุ", value: product.material },
    { "@type": "PropertyValue", name: "ขนาด", value: product.dimensions },
    {
      "@type": "PropertyValue",
      name: "ระดับสภาพ",
      value: CONDITION_LABELS[product.conditionGrade].th,
    },
    {
      "@type": "PropertyValue",
      name: "สถานะการตรวจสอบและใบรับรอง",
      value: AUTHENTICITY_LABELS[product.authenticityStatus] || product.authenticityStatus,
    },
  ];

  if (product.yearBE) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "ปี พ.ศ.",
      value: String(product.yearBE),
    });
  }
  if (product.yearCE) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "ปี ค.ศ.",
      value: String(product.yearCE),
    });
  }
  if (product.edition) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "รุ่น / แบบ",
      value: product.edition,
    });
  }
  if (product.weight) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "น้ำหนัก",
      value: product.weight,
    });
  }
  if (product.serialNumber) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "หมายเลขกำกับบนวัตถุจริง",
      value: product.serialNumber,
    });
  }
  if (product.denomination) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "ชนิดราคาหน้าเหรียญ/ธนบัตร",
      value: product.denomination,
    });
  }
  if (product.signatures) {
    additionalProperty.push({
      "@type": "PropertyValue",
      name: "ลายเซ็นบนธนบัตร",
      value: product.signatures,
    });
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${itemUrl}#product`,
        url: itemUrl,
        name: product.nameTh,
        alternateName: product.nameEn,
        sku: product.catalogCode,
        mpn: product.serialNumber || product.catalogCode,
        description: `${product.eraLabel} • ${product.conditionNote} — ${product.history}`,
        category: product.category.nameTh,
        material: product.material,
        countryOfOrigin: {
          "@type": "Country",
          name: product.country,
        },
        brand: {
          "@type": "Organization",
          name: product.makerOrMint,
        },
        image: product.images.map((i) => absoluteUrl(i.highResUrl || i.url)),
        additionalProperty,
        offers: {
          "@type": "Offer",
          "@id": `${itemUrl}#offer`,
          url: itemUrl,
          priceCurrency: "THB",
          price: product.priceThb,
          availability: isAvailable
            ? "https://schema.org/InStock"
            : "https://schema.org/OutOfStock",
          itemCondition: "https://schema.org/UsedCondition",
          seller: { "@id": `${siteUrl}/#organization` },
          hasMerchantReturnPolicy: { "@id": `${siteUrl}/#return-policy` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: shippingCost,
              currency: "THB",
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "TH",
            },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: {
                "@type": "QuantitativeValue",
                minValue: 1,
                maxValue: 2,
                unitCode: "DAY",
              },
              transitTime: {
                "@type": "QuantitativeValue",
                minValue: 1,
                maxValue: 3,
                unitCode: "DAY",
              },
            },
          },
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "หน้าแรก", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "คอลเลกชัน", item: `${siteUrl}/catalog` },
          {
            "@type": "ListItem",
            position: 3,
            name: product.category.nameTh,
            item: `${siteUrl}/category/${product.category.slug}`,
          },
          { "@type": "ListItem", position: 4, name: product.nameTh, item: itemUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
    ],
  };
}

export function buildArticleGraphJsonLd(article: {
  slug: string;
  titleTh: string;
  titleEn: string | null;
  category: string;
  eraTag: string | null;
  coverImage: string | null;
  excerpt: string;
  content: string;
  publishedAt: Date | null;
  updatedAt: Date;
  author: { fullName: string } | null;
}) {
  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/articles/${article.slug}`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${articleUrl}#article`,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": articleUrl,
        },
        headline: article.titleTh,
        ...(article.titleEn ? { alternativeHeadline: article.titleEn } : {}),
        description: article.excerpt,
        image: absoluteUrl(article.coverImage || DEFAULT_OG_IMAGE),
        articleSection: article.category,
        keywords: [
          article.category,
          ...(article.eraTag ? [article.eraTag] : []),
          "หอสะสม รัตนกาล",
          "วัตถุสะสมทางประวัติศาสตร์",
        ],
        inLanguage: "th-TH",
        datePublished: (article.publishedAt || article.updatedAt).toISOString(),
        dateModified: article.updatedAt.toISOString(),
        author: {
          "@type": "Person",
          name: article.author?.fullName || "ฝ่ายภัณฑารักษ์ หอสะสม รัตนกาล",
        },
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "หน้าแรก", item: siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "บทความและประวัติศาสตร์",
            item: `${siteUrl}/articles`,
          },
          { "@type": "ListItem", position: 3, name: article.titleTh, item: articleUrl },
        ],
      },
    ],
  };
}
