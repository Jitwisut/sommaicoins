import Link from "@/components/NavigationLink";
import { ArrowUpRight } from "lucide-react";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { HeritageShowcase } from "@/components/home/HeritageShowcase";
import type { ShowcaseProduct } from "@/components/home/ProductInspectionMorph";
import { ProductCard } from "@/components/catalog/ProductCard";
import { HeritageTimeline, type TimelineEntry } from "@/components/home/HeritageTimeline";
import { TrustCharter } from "@/components/home/TrustCharter";
import { formatThaiDate } from "@/lib/format";
import {
  buildCanonicalMetadata,
  buildCollectionJsonLd,
  getHomeFaqs,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArchivalFaqSection } from "@/components/seo/ArchivalFaqSection";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "หอสะสม รัตนกาล | Rattanakal Archive — วัตถุสะสมทางประวัติศาสตร์",
  description:
    "หอจัดแสดงและซื้อขายเหรียญกษาปณ์โบราณ เหรียญเงินการค้า เหรียญที่ระลึกในหลวงรัชกาลที่ 9 ธนบัตรรัฐบาลสยาม พระเครื่อง และพระบูชา พร้อมภาพถ่ายจริงความละเอียดสูงและมุมมอง 3 มิติ",
  path: "/",
});

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

export default async function HomePage() {
  const [settings, heroProducts, categories, featuredProducts, timelineProducts, articles] =
    await Promise.all([
      getStoreSettings(),
      prisma.product.findMany({
        where: { isHeroShowcase: true, status: { not: ProductStatus.ARCHIVED } },
        orderBy: [{ heroOrder: "asc" }, { createdAt: "asc" }],
        take: 5,
        include: {
          category: { select: { slug: true, nameTh: true, nameEn: true } },
          images: { orderBy: { displayOrder: "asc" } },
          certificates: {
            select: { id: true, issuerName: true, certificateNo: true, gradeOrVerdict: true },
          },
        },
      }),
      prisma.category.findMany({
        where: { isVisible: true },
        orderBy: { displayOrder: "asc" },
        include: {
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
        include: {
          category: { select: { slug: true, nameTh: true } },
          images: { orderBy: { displayOrder: "asc" } },
          certificates: { select: { id: true, issuerName: true } },
        },
      }),
      prisma.product.findMany({
        where: {
          status: { not: ProductStatus.ARCHIVED },
          yearBE: { not: null },
          yearCE: { not: null },
        },
        orderBy: [{ yearCE: "asc" }, { catalogCode: "asc" }],
        include: { images: { orderBy: { displayOrder: "asc" }, take: 1 } },
      }),
      prisma.article.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
        take: 3,
      }),
    ]);

  const showcaseItems: ShowcaseProduct[] = heroProducts.map((p) => ({
    id: p.id,
    catalogCode: p.catalogCode,
    slug: p.slug,
    nameTh: p.nameTh,
    nameEn: p.nameEn,
    subtitle: p.subtitle,
    categorySlug: p.category.slug,
    categoryNameTh: p.category.nameTh,
    categoryNameEn: p.category.nameEn,
    yearBE: p.yearBE,
    yearCE: p.yearCE,
    eraLabel: p.eraLabel,
    edition: p.edition,
    makerOrMint: p.makerOrMint,
    country: p.country,
    material: p.material,
    dimensions: p.dimensions,
    weight: p.weight,
    serialNumber: p.serialNumber,
    denomination: p.denomination,
    signatures: p.signatures,
    gradeInfo: p.gradeInfo,
    temple: p.temple,
    moldType: p.moldType,
    consecrator: p.consecrator,
    defectNotes: p.defectNotes,
    conditionGrade: p.conditionGrade,
    conditionNote: p.conditionNote,
    history: p.history,
    provenanceNote: p.provenanceNote,
    priceThb: p.priceThb,
    stock: p.stock,
    status: p.status,
    authenticityStatus: p.authenticityStatus,
    showcaseTheme: p.showcaseTheme,
    showcaseScale: p.showcaseScale,
    showcaseOffsetY: p.showcaseOffsetY,
    showcaseCameraAngle: p.showcaseCameraAngle,
    showcaseCutoutUrl:
      p.showcaseCutoutUrl ||
      p.images[0]?.url ||
      "",
    showcaseHeadlineTh: p.showcaseHeadlineTh || "มรดก",
    showcaseSubwordTh: p.showcaseSubwordTh || "แห่งกาลเวลา",
    showcaseHeadlineEn: p.showcaseHeadlineEn || "Heritage",
    showcaseSubwordEn: p.showcaseSubwordEn || "Collection",
    artifactType3D: p.artifactType3D,
    modelGlbUrl: p.modelGlbUrl,
    textureFrontUrl: p.textureFrontUrl,
    textureBackUrl: p.textureBackUrl,
    textureFrontBump: p.textureFrontBump,
    textureBackBump: p.textureBackBump,
    is3DPhotoMapped: p.is3DPhotoMapped,
    images: p.images.map((i) => ({
      id: i.id,
      url: i.url,
      highResUrl: i.highResUrl,
      role: i.role,
      altTh: i.altTh,
    })),
    certificates: p.certificates,
  }));

  const timelineEntries: TimelineEntry[] = timelineProducts
    .filter((p) => p.yearBE && p.yearCE && p.images[0])
    .map((p) => ({
      yearBE: p.yearBE!,
      yearCE: p.yearCE!,
      eraTitle: p.eraLabel,
      headline: p.nameTh,
      summary: p.history,
      slug: p.slug,
      catalogCode: p.catalogCode,
      imageUrl: p.images[0].url,
      country: p.country,
    }));

  const visualCategories = categories.filter((c) => c.coverImage);
  const archivalOpeningCategories = categories.filter((c) => !c.coverImage);
  const homeFaqs = getHomeFaqs(settings);
  const homeCollectionJsonLd = buildCollectionJsonLd({
    name: "ทะเบียนวัตถุสะสมทั้งหมดในคลัง หอสะสม รัตนกาล",
    description:
      "รายการเหรียญกษาปณ์โบราณ เหรียญที่ระลึก และธนบัตรรัฐบาลสยามที่ผ่านการบันทึกภาพถ่ายความละเอียดสูงจากวัตถุจริง",
    path: "/",
    items: featuredProducts.map((p) => ({
      nameTh: p.nameTh,
      slug: p.slug,
      priceThb: p.priceThb,
      catalogCode: p.catalogCode,
      imageUrl: p.images[0]?.url ?? null,
    })),
  });

  return (
    <div>
      <JsonLd data={homeCollectionJsonLd} />
      <HeritageShowcase items={showcaseItems} />

      <section
        aria-labelledby="categories-heading"
        className="bg-ivory py-10 lg:py-14 border-b border-charcoal"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="archival-rule py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-7 space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="seal-mark" aria-hidden="true" />
                <span className="archival-label text-[11px] text-seal font-medium">
                  Collections
                </span>
              </div>
              <h2
                id="categories-heading"
                className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight"
              >
                เลือกชมตามหมวด
              </h2>
            </div>
            <div className="lg:col-span-5 lg:text-right">
              <p className="text-sm sm:text-[15px] text-secondary leading-relaxed">
                <Link href="/catalog" className="underline underline-offset-4">ดูทั้งหมด {featuredProducts.length} รายการ</Link>
              </p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-x-8 gap-y-12">
            {visualCategories.map((cat, index) => {
              const spanClass =
                index === 0
                  ? "lg:col-span-7"
                  : index === 1
                    ? "lg:col-span-5"
                    : index === 2
                      ? "lg:col-span-5"
                      : "lg:col-span-7";
              return (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className={`${spanClass} group flex flex-col border-t-2 border-charcoal pt-3 transition-colors`}
                >
                  <div className="flex items-baseline justify-between gap-4 pb-3">
                    <div className="flex items-baseline gap-3">
                      <span className="font-editorial italic text-xl text-seal">
                        {ROMAN[index] ?? index + 1}
                      </span>
                      <span className="font-ui-en text-[11px] text-muted uppercase tracking-widest">
                        {String(cat._count.products).padStart(2, "0")} รายการ
                      </span>
                    </div>
                    <span className="font-editorial italic text-sm text-secondary hidden sm:inline">
                      {cat.nameEn}
                    </span>
                  </div>

                  <div className="aspect-[16/10] bg-beige overflow-hidden border border-charcoal/20">
                    {cat.coverImage && (
                      <img
                        src={cat.coverImage}
                        alt={cat.nameTh}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                      />
                    )}
                  </div>

                  <div className="pt-4 pb-2 border-b border-border flex items-end justify-between gap-4">
                    <div className="space-y-1">
                      <h3 className="font-heritage-th text-2xl font-semibold text-charcoal group-hover:text-seal transition-colors">
                        {cat.nameTh}
                      </h3>
                      <p className="text-sm text-secondary line-clamp-2 max-w-xl">
                        {cat.description}
                      </p>
                    </div>
                    <span className="w-10 h-10 border border-charcoal inline-flex items-center justify-center shrink-0 text-charcoal group-hover:bg-charcoal group-hover:text-ivory transition-colors">
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {archivalOpeningCategories.length > 0 && (
            <div className="mt-16 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b-2 border-charcoal">
                <div className="flex items-center gap-2.5">
                  <span className="seal-mark" aria-hidden="true" />
                  <h3 className="font-heritage-th text-lg sm:text-xl font-semibold text-charcoal">
                    หมวดอื่น ๆ
                  </h3>
                </div>
              </div>

              <div className="divide-y divide-charcoal/25 border-b-2 border-charcoal">
                {archivalOpeningCategories.map((cat, idx) => (
                  <Link
                    key={cat.id}
                    href={`/category/${cat.slug}`}
                    className="group py-6 px-2 sm:px-3 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center hover:bg-beige transition-colors"
                  >
                    <div className="lg:col-span-2 flex items-baseline lg:flex-col gap-3 lg:gap-0.5">
                      <span className="font-editorial italic text-2xl text-seal leading-none">
                        {ROMAN[visualCategories.length + idx] ?? idx + 5}.
                      </span>
                      <span className="font-ui-en text-[11px] uppercase tracking-widest text-muted">
                        {cat.nameEn}
                      </span>
                    </div>

                    <div className="lg:col-span-3">
                      <h4 className="font-heritage-th text-2xl font-semibold text-charcoal group-hover:text-seal transition-colors">
                        {cat.nameTh}
                      </h4>
                    </div>

                    <div className="lg:col-span-4">
                      <p className="text-sm text-secondary leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4">
                      <span className="inline-flex items-center gap-2 font-ui-en text-[11px] text-charcoal uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 bg-seal" aria-hidden="true" />
                        {cat._count.products > 0
                          ? `${cat._count.products} รายการ`
                          : "เร็ว ๆ นี้"}
                      </span>
                      <span className="px-4 py-2 border border-charcoal text-xs font-medium text-charcoal group-hover:bg-charcoal group-hover:text-ivory transition-colors whitespace-nowrap">
                        ดูหมวดนี้
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="featured-heading"
        className="bg-ivory py-10 lg:py-14"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="archival-rule py-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="seal-mark" aria-hidden="true" />
                <span className="archival-label text-[11px] text-seal font-medium">
                  Catalogue
                </span>
              </div>
              <h2
                id="featured-heading"
                className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight"
              >
                รายการแนะนำ
              </h2>
            </div>
            <Link href="/catalog" className="btn-secondary shrink-0">
              ดูทั้งหมด {featuredProducts.length} รายการ
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {featuredProducts.slice(0, 6).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      <HeritageTimeline entries={timelineEntries} />

      <TrustCharter settings={settings} />

      <section
        aria-labelledby="editorial-heading"
        className="bg-ivory py-10 lg:py-14"
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="archival-rule py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <span className="seal-mark" aria-hidden="true" />
                <span className="archival-label text-[11px] text-seal font-medium">
                  Journal
                </span>
              </div>
              <h2
                id="editorial-heading"
                className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight"
              >
                บันทึกนักสะสม
              </h2>
            </div>
            <Link
              href="/articles"
              className="btn-secondary shrink-0 text-sm"
            >
              อ่านบทความทั้งหมด
            </Link>
          </div>

          {articles.length > 0 && (
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 border-b-2 border-charcoal pb-10">
              <Link
                href={`/articles/${articles[0].slug}`}
                className="lg:col-span-7 lg:pr-10 lg:border-r border-charcoal/25 group flex flex-col space-y-5 pb-8 lg:pb-0"
              >
                <div className="flex items-center justify-between text-xs font-ui-en text-muted">
                  <span className="text-seal font-medium">{articles[0].category}</span>
                  {articles[0].eraTag && <span>{articles[0].eraTag}</span>}
                </div>
                {articles[0].coverImage && (
                  <div className="aspect-[16/9] bg-beige border border-charcoal/20 overflow-hidden">
                    <img
                      src={articles[0].coverImage}
                      alt={articles[0].titleTh}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="space-y-3">
                  <h3 className="font-heritage-th text-2xl sm:text-3xl font-semibold text-charcoal leading-snug group-hover:text-seal transition-colors">
                    {articles[0].titleTh}
                  </h3>
                  <p className="text-sm sm:text-[15px] text-secondary leading-relaxed">
                    {articles[0].excerpt}
                  </p>
                  <span className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-charcoal border-b border-charcoal pb-0.5 group-hover:border-seal group-hover:text-seal transition-colors">
                    อ่านบทความฉบับเต็ม
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>

              <div className="lg:col-span-5 lg:pl-10 flex flex-col divide-y divide-charcoal/25 border-t lg:border-t-0 border-charcoal/25">
                {articles.slice(1).map((art) => (
                  <Link
                    key={art.id}
                    href={`/articles/${art.slug}`}
                    className="py-6 first:lg:pt-0 flex flex-col justify-between gap-3 flex-1 group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-ui-en text-muted">
                        <span className="text-seal font-medium">
                          {art.category}
                        </span>
                        {art.publishedAt && (
                          <span>{formatThaiDate(art.publishedAt)}</span>
                        )}
                      </div>
                      <h3 className="font-heritage-th text-xl font-semibold text-charcoal leading-snug group-hover:text-seal transition-colors">
                        {art.titleTh}
                      </h3>
                      <p className="text-sm text-secondary line-clamp-3 leading-relaxed">
                        {art.excerpt}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal uppercase tracking-wider group-hover:text-seal">
                      อ่านบันทึกฉบับเต็ม
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <ArchivalFaqSection
        eyebrow="FAQ"
        title="คำถามที่พบบ่อย"
        subtitle="การตรวจสอบวัตถุ การติดต่อร้าน และการจัดส่ง"
        faqs={homeFaqs}
      />
    </div>
  );
}
