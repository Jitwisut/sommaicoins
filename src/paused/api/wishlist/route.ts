import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin } from "@/lib/auth";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ items: [] });
    }

    const items = await prisma.wishlistItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          include: {
            category: { select: { nameTh: true, slug: true } },
            images: { orderBy: { displayOrder: "asc" }, take: 2 },
          },
        },
      },
    });

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดรายการโปรดได้");
  }
}

const toggleSchema = z.object({
  productId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบเพื่อบันทึกรายการโปรด" },
        { status: 401 }
      );
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = toggleSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const productExists = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
      select: { id: true },
    });
    if (!productExists) {
      return NextResponse.json({ error: "ไม่พบวัตถุสะสมรายการนี้" }, { status: 404 });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: { userId: user.id, productId: parsed.data.productId },
      },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return NextResponse.json({ saved: false });
    }

    await prisma.wishlistItem.create({
      data: { userId: user.id, productId: parsed.data.productId },
    });
    return NextResponse.json({ saved: true });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถอัปเดตรายการโปรดได้");
  }
}
