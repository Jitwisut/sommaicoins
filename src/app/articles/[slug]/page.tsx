import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatThaiDate } from "@/lib/format";
import {
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildArticleGraphJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const art = await prisma.article.findUnique({
    where: { slug },
    include: { author: { select: { fullName: true } } },
  });
  if (!art) return { title: "ไม่พบบทความ" };

  const canonical = absoluteUrl(`/articles/${art.slug}`);
  const ogImg = absoluteUrl(art.coverImage || DEFAULT_OG_IMAGE);

  return {
    title: art.titleTh,
    description: art.excerpt,
    keywords: [
      art.category,
      ...(art.eraTag ? [art.eraTag] : []),
      "หอสะสม รัตนกาล",
      "ประวัติศาสตร์วัตถุสะสม",
    ],
    alternates: {
      canonical,
      languages: { "th-TH": canonical },
      types: {
        "text/plain": [
          { url: absoluteUrl("/llms.txt"), title: "Rattanakal Archive LLMs.txt" },
        ],
      },
    },
    openGraph: {
      type: "article",
      locale: "th_TH",
      siteName: "หอสะสม รัตนกาล | Rattanakal Archive",
      title: art.titleTh,
      description: art.excerpt,
      url: canonical,
      publishedTime: (art.publishedAt || art.updatedAt).toISOString(),
      modifiedTime: art.updatedAt.toISOString(),
      authors: [art.author?.fullName || "ฝ่ายภัณฑารักษ์ หอสะสม รัตนกาล"],
      images: [{ url: ogImg, alt: art.titleTh }],
    },
    twitter: {
      card: "summary_large_image",
      title: art.titleTh,
      description: art.excerpt,
      images: [ogImg],
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await prisma.article.findUnique({
    where: { slug },
    include: { author: { select: { fullName: true } } },
  });

  if (!article || !article.isPublished) notFound();

  const paragraphs = article.content.split(/\n\n+/);
  const articleJsonLd = buildArticleGraphJsonLd(article);

  return (
    <article className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <JsonLd data={articleJsonLd} />
      <Link
        href="/articles"
        className="inline-flex items-center gap-2 text-sm text-secondary hover:text-charcoal mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        กลับไปยังหน้าบทความและประวัติศาสตร์
      </Link>

      <header className="space-y-4 pb-8 border-b border-border">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span className="font-semibold text-brass-dark">{article.category}</span>
          {article.eraTag && <span>• {article.eraTag}</span>}
          {article.publishedAt && <span>• {formatThaiDate(article.publishedAt)}</span>}
        </div>
        <h1 className="text-3xl sm:text-4xl font-semibold text-charcoal leading-snug">
          {article.titleTh}
        </h1>
        {article.titleEn && (
          <p className="font-editorial italic text-xl text-secondary">
            {article.titleEn}
          </p>
        )}
        <p className="text-sm text-muted">
          เรียบเรียงโดย {article.author?.fullName || "ฝ่ายภัณฑารักษ์ หอสะสมรัตนกาล"}
        </p>
      </header>

      {article.coverImage && (
        <figure className="my-8 bg-beige border border-border rounded-[4px] overflow-hidden">
          <img
            src={article.coverImage}
            alt={article.titleTh}
            className="w-full max-h-[460px] object-cover"
          />
        </figure>
      )}

      <div className="space-y-5 text-[17px] text-charcoal leading-[1.85]">
        {paragraphs.map((block, i) => {
          if (block.startsWith("### ")) {
            return (
              <h2
                key={i}
                className="text-xl sm:text-2xl font-semibold text-charcoal pt-4"
              >
                {block.replace(/^###\s+/, "")}
              </h2>
            );
          }
          return (
            <p key={i} className="text-secondary whitespace-pre-line">
              {block}
            </p>
          );
        })}
      </div>

      <div className="mt-12 pt-8 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <p className="text-sm text-secondary">
          สนใจชมวัตถุจริงที่เกี่ยวข้องกับบทความนี้ในคลังสะสมของเรา
        </p>
        <Link href="/catalog" className="btn-primary">
          สำรวจคอลเลกชันทั้งหมด
        </Link>
      </div>
    </article>
  );
}
