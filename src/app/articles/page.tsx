import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatThaiDate } from "@/lib/format";
import {
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  getSiteUrl,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "บทความและประวัติศาสตร์",
  description:
    "บทความประวัติศาสตร์เหรียญกษาปณ์โบราณ ธนบัตรรัฐบาลสยาม เหรียญที่ระลึก และคู่มือการพิจารณาวัตถุสะสมที่ตรวจสอบได้ตามหลักวิชาการ",
  path: "/articles",
});

export default async function ArticlesPage() {
  const articles = await prisma.article.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
    include: { author: { select: { fullName: true } } },
  });

  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "บทความและประวัติศาสตร์", path: "/articles" },
  ]);
  const articleListJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    url: `${siteUrl}/articles`,
    name: "บทความประวัติศาสตร์และบันทึกการสะสม — หอสะสม รัตนกาล",
    inLanguage: "th-TH",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: articles.length,
      itemListElement: articles.map((a, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${siteUrl}/articles/${a.slug}`,
        name: a.titleTh,
        ...(a.coverImage ? { image: absoluteUrl(a.coverImage) } : {}),
      })),
    },
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={articleListJsonLd} />
      <div className="pb-8 border-b border-border space-y-2 max-w-3xl">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Archive Journal • บทความและประวัติศาสตร์
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-charcoal">
          บันทึกประวัติศาสตร์และองค์ความรู้การสะสม
        </h1>
        <p className="text-base text-secondary">
          รวบรวมบทความเชิงประวัติศาสตร์เกี่ยวกับวิวัฒนาการเงินตราสยาม เหรียญการค้าแห่งเอเชีย
          เหรียญที่ระลึก และหลักการพิจารณาสภาพวัตถุสะสมอย่างถูกต้องตามหลักวิชาการ
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
        {articles.map((art) => (
          <article
            key={art.id}
            className="group bg-surface border border-border hover:border-charcoal rounded-[4px] overflow-hidden flex flex-col transition-colors"
          >
            {art.coverImage && (
              <Link
                href={`/articles/${art.slug}`}
                className="aspect-[16/9] bg-beige border-b border-border overflow-hidden block"
              >
                <img
                  src={art.coverImage}
                  alt={art.titleTh}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </Link>
            )}
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-semibold text-brass-dark">{art.category}</span>
                  {art.eraTag && <span>• {art.eraTag}</span>}
                  {art.publishedAt && <span>• {formatThaiDate(art.publishedAt)}</span>}
                </div>
                <Link href={`/articles/${art.slug}`}>
                  <h2 className="text-xl font-semibold text-charcoal group-hover:text-olive leading-snug">
                    {art.titleTh}
                  </h2>
                </Link>
                {art.titleEn && (
                  <p className="font-editorial italic text-base text-secondary">
                    {art.titleEn}
                  </p>
                )}
                <p className="text-sm text-secondary leading-relaxed">{art.excerpt}</p>
              </div>
              <div className="pt-4 border-t border-border flex items-center justify-between text-sm font-medium text-charcoal">
                <span>โดย {art.author?.fullName || "ฝ่ายภัณฑารักษ์ หอสะสมรัตนกาล"}</span>
                <Link
                  href={`/articles/${art.slug}`}
                  className="inline-flex items-center gap-1 hover:text-olive"
                >
                  อ่านบทความ
                  <ArrowUpRight className="w-4 h-4 text-brass-dark" />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
