import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { ProductDetailClient } from "@/components/item/ProductDetailClient";
import {
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildProductFaqs,
  buildProductGraphJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArchivalFaqSection } from "@/components/seo/ArchivalFaqSection";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { nameTh: true } },
      images: { orderBy: { displayOrder: "asc" }, take: 2 },
    },
  });
  if (!product) return { title: "ไม่พบวัตถุสะสม" };

  const canonical = absoluteUrl(`/items/${product.slug}`);
  const title = `${product.nameTh} (${product.catalogCode})`;
  const description = `${product.eraLabel} • ${product.material} • ${product.conditionNote}`;
  const ogImages =
    product.images.length > 0
      ? product.images.map((img) => ({
          url: absoluteUrl(img.highResUrl || img.url),
          alt: img.altTh || product.nameTh,
        }))
      : [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: product.nameTh }];

  return {
    title,
    description,
    keywords: [
      product.nameTh,
      product.nameEn,
      product.catalogCode,
      product.category.nameTh,
      product.eraLabel,
      product.makerOrMint,
      product.country,
      ...(product.serialNumber ? [product.serialNumber] : []),
    ],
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
      type: "website",
      locale: "th_TH",
      siteName: "หอสะสม รัตนกาล | Rattanakal Archive",
      title,
      description,
      url: canonical,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImages[0].url],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    prisma.product.findUnique({
      where: { slug },
      include: {
        category: { select: { slug: true, nameTh: true, nameEn: true } },
        images: { orderBy: { displayOrder: "asc" } },
        certificates: { orderBy: { createdAt: "desc" } },
      },
    }),
    getStoreSettings(),
  ]);

  if (!product || product.status === ProductStatus.ARCHIVED) {
    notFound();
  }

  const related = await prisma.product.findMany({
    where: {
      id: { not: product.id },
      status: { not: ProductStatus.ARCHIVED },
      OR: [{ categoryId: product.categoryId }, { country: product.country }],
    },
    take: 4,
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    include: {
      category: { select: { slug: true, nameTh: true } },
      images: { orderBy: { displayOrder: "asc" }, take: 2 },
      certificates: { select: { id: true, issuerName: true } },
    },
  });

  const productFaqs = buildProductFaqs(product, settings);
  const productGraphJsonLd = buildProductGraphJsonLd(product, settings, productFaqs);

  const serializedProduct = {
    ...product,
    certificates: product.certificates.map((c) => ({
      ...c,
      issuedDate: c.issuedDate ? c.issuedDate.toISOString() : null,
    })),
  };

  return (
    <>
      <JsonLd data={productGraphJsonLd} />
      <ProductDetailClient product={serializedProduct} related={related} />
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 pb-14">
        <ArchivalFaqSection
          eyebrow={`Lot ${product.catalogCode} / Factual Q&A`}
          title={`คำถามที่พบบ่อยเกี่ยวกับ ${product.nameTh}`}
          faqs={productFaqs}
          includeSchema={false}
          compact={true}
        />
      </div>
    </>
  );
}
