import { notFound } from "next/navigation";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";
import {
  DEFAULT_OG_IMAGE,
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  buildCollectionJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  if (!cat) return { title: "ไม่พบหมวดหมู่" };
  return buildCanonicalMetadata({
    title: `${cat.nameTh} (${cat.nameEn})`,
    description: cat.description,
    path: `/category/${cat.slug}`,
    image: cat.coverImage || DEFAULT_OG_IMAGE,
  });
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [category, categories, products, allFacets] = await Promise.all([
    prisma.category.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            products: { where: { status: { not: ProductStatus.ARCHIVED } } },
          },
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
      where: {
        category: { slug },
        status: { not: ProductStatus.ARCHIVED },
      },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { slug: true, nameTh: true } },
        images: { orderBy: { displayOrder: "asc" } },
        certificates: { select: { id: true, issuerName: true } },
      },
    }),
    prisma.product.findMany({
      where: { status: { not: ProductStatus.ARCHIVED } },
      select: { country: true, material: true },
    }),
  ]);

  if (!category) notFound();

  const countries = Array.from(new Set(allFacets.map((p) => p.country))).sort();
  const materials = Array.from(
    new Set(
      allFacets.map((p) =>
        p.material.includes("เงิน")
          ? "โลหะสีเงิน"
          : p.material.includes("ทองแดง")
            ? "เนื้อทองแดง"
            : p.material.includes("กระดาษ")
              ? "กระดาษพิมพ์ธนบัตร"
              : p.material
      )
    )
  );

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "คอลเลกชัน", path: "/catalog" },
    { name: category.nameTh, path: `/category/${category.slug}` },
  ]);
  const collectionJsonLd = buildCollectionJsonLd({
    name: `${category.nameTh} (${category.nameEn}) — หอสะสม รัตนกาล`,
    description: category.description,
    path: `/category/${category.slug}`,
    items: products.map((p) => ({
      nameTh: p.nameTh,
      slug: p.slug,
      priceThb: p.priceThb,
      catalogCode: p.catalogCode,
      imageUrl: p.images[0]?.url ?? null,
    })),
  });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={collectionJsonLd} />
      <CatalogExplorer
        initialProducts={products}
        categories={categories}
        countries={countries}
        materials={materials}
        lockedCategory={category}
      />
    </>
  );
}
