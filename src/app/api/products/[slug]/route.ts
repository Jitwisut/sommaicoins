import { NextRequest, NextResponse } from "next/server";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        certificates: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!product || product.status === ProductStatus.ARCHIVED) {
      return NextResponse.json({ error: "ไม่พบวัตถุสะสมรายการนี้" }, { status: 404 });
    }

    const related = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        status: { not: ProductStatus.ARCHIVED },
        OR: [
          { categoryId: product.categoryId },
          { country: product.country },
        ],
      },
      take: 4,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        category: { select: { slug: true, nameTh: true } },
        images: { orderBy: { displayOrder: "asc" }, take: 2 },
      },
    });

    return NextResponse.json({ product, related });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดรายละเอียดวัตถุสะสมได้");
  }
}
