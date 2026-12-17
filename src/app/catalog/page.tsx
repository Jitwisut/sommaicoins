import { catalogWhere } from "@/lib/catalog-query";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CatalogExplorer } from "@/components/catalog/CatalogExplorer";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  buildCollectionJsonLd,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "คอลเลกชันวัตถุสะสมทั้งหมด",
  description:
    "ค้นหาและคัดกรองพระเครื่อง เหรียญกษาปณ์โบราณ เหรียญที่ระลึก และธนบัตรรัฐบาลสยามพร้อมภาพถ่ายความละเอียดสูงตามปี พ.ศ./ค.ศ. ประเทศ วัสดุ และสภาพวัตถุ",
  path: "/catalog",
});

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const sp = await searchParams;

  const query = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" ? sp.category.trim() || "all" : "all";
  const [products, categories, facets] = await Promise.all([
    prisma.product.findMany({
      where: catalogWhere(query, category),
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { slug: true, nameTh: true } },
        images: { orderBy: { displayOrder: "asc" } },
        certificates: { select: { id: true, issuerName: true } },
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
      select: { country: true, material: true },
    }),
  ]);

  const countries = Array.from(new Set(facets.map((p) => p.country))).sort();
  const materials = Array.from(
    new Set(
      facets.map((p) =>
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
    { name: "คอลเลกชันวัตถุสะสมทั้งหมด", path: "/catalog" },
  ]);
  const collectionJsonLd = buildCollectionJsonLd({
    name: "คอลเลกชันวัตถุสะสมทั้งหมด — หอสะสม รัตนกาล",
    description:
      "ทะเบียนวัตถุสะสมทางประวัติศาสตร์ เหรียญกษาปณ์โบราณ เหรียญที่ระลึก และธนบัตรรัฐบาลสยาม",
    path: "/catalog",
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
        key={JSON.stringify([query, category])}
        initialCategory={category}
        initialQuery={query}
      />
    </>
  );
}
