import { NextResponse } from "next/server";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json(
      { error: "ไม่มีสิทธิ์เข้าถึงระบบหลังบ้าน" },
      { status: code },
    );
  }

  const [totalProducts, availableProducts, soldProducts, recentAuditLogs] =
    await Promise.all([
      prisma.product.count({
        where: { status: { not: ProductStatus.ARCHIVED } },
      }),
      prisma.product.count({
        where: { status: ProductStatus.AVAILABLE, stock: { gt: 0 } },
      }),
      prisma.product.count({ where: { status: ProductStatus.SOLD } }),
      prisma.auditLog.findMany({
        take: 7,
        orderBy: { createdAt: "desc" },
        select: { id: true, action: true, summary: true, createdAt: true },
      }),
    ]);
  return NextResponse.json({
    kpis: { totalProducts, availableProducts, soldProducts },
    recentAuditLogs,
  });
}
