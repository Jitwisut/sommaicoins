import { catalogWhere } from "@/lib/catalog-query";
import { NextRequest, NextResponse } from "next/server";
import { ConditionGrade, Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const category = sp.get("category")?.trim();
    const country = sp.get("country")?.trim();
    const material = sp.get("material")?.trim();
    const condition = sp.get("condition")?.trim();
    const availability = sp.get("availability")?.trim();
    const authenticity = sp.get("authenticity")?.trim();
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const year = sp.get("year") ? Number(sp.get("year")) : undefined;
    const sort = sp.get("sort") || "featured";

    const where = catalogWhere(q, category);
    const andClauses: Prisma.ProductWhereInput[] = [];

    if (country && country !== "all") {
      where.country = { contains: country, mode: "insensitive" };
    }

    if (material && material !== "all") {
      where.material = { contains: material === "กระดาษพิมพ์ธนบัตร" ? "กระดาษ" : material, mode: "insensitive" };
    }

    if (
      condition &&
      condition !== "all" &&
      Object.values(ConditionGrade).includes(condition as ConditionGrade)
    ) {
      where.conditionGrade = condition as ConditionGrade;
    }

    if (availability === "available") {
      where.status = ProductStatus.AVAILABLE;
      where.stock = { gt: 0 };
    } else if (availability === "sold") {
      where.status = { in: [ProductStatus.SOLD, ProductStatus.RESERVED] };
    }

    if (authenticity && authenticity !== "all") {
      where.authenticityStatus = authenticity;
    }

    const priceFilter: Prisma.IntFilter = {};
    if (minPrice !== undefined && Number.isFinite(minPrice) && minPrice >= 0) {
      priceFilter.gte = Math.floor(minPrice);
    }
    if (maxPrice !== undefined && Number.isFinite(maxPrice) && maxPrice >= 0) {
      priceFilter.lte = Math.floor(maxPrice);
    }
    if (Object.keys(priceFilter).length > 0) {
      where.priceThb = priceFilter;
    }

    if (year !== undefined && Number.isFinite(year) && year > 0) {
      andClauses.push({
        OR: [{ yearBE: Math.floor(year) }, { yearCE: Math.floor(year) }],
      });
    }

    if (andClauses.length > 0) {
      where.AND = andClauses;
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ];
    if (sort === "newest") {
      orderBy = [{ isNewArrival: "desc" }, { createdAt: "desc" }];
    } else if (sort === "price_asc") {
      orderBy = [{ priceThb: "asc" }];
    } else if (sort === "price_desc") {
      orderBy = [{ priceThb: "desc" }];
    } else if (sort === "year_asc") {
      orderBy = [{ yearCE: "asc" }];
    } else if (sort === "year_desc") {
      orderBy = [{ yearCE: "desc" }];
    }

    const [products, categories, facets] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        include: {
          category: {
            select: { id: true, slug: true, nameTh: true, nameEn: true },
          },
          images: { orderBy: { displayOrder: "asc" } },
          certificates: { select: { id: true, issuerName: true, certificateNo: true } },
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
        select: { country: true, material: true, priceThb: true },
      }),
    ]);

    const countries = Array.from(new Set(facets.map((f) => f.country))).sort();
    const materials = Array.from(
      new Set(
        facets.map((f) =>
          f.material.includes("เงิน")
            ? "โลหะสีเงิน"
            : f.material.includes("ทองแดง")
              ? "เนื้อทองแดง"
              : f.material.includes("กระดาษ")
                ? "กระดาษพิมพ์ธนบัตร"
                : f.material
        )
      )
    );

    return NextResponse.json({
      products,
      categories,
      facets: { countries, materials },
      total: products.length,
    });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดรายการวัตถุสะสมได้" },
      { status: 500 }
    );
  }
}
