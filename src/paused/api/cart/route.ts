import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

export async function GET() {
  try {
    const [user, settings] = await Promise.all([getCurrentUser(), getStoreSettings()]);
    if (!user) {
      return NextResponse.json({
        items: [],
        subtotalThb: 0,
        shippingThb: 0,
        totalThb: 0,
        shippingFeeThb: settings.shippingFeeThb,
        freeShippingThresholdThb: settings.freeShippingThresholdThb,
      });
    }

    const items = await prisma.cartItem.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          include: {
            category: { select: { nameTh: true, slug: true } },
            images: { orderBy: { displayOrder: "asc" }, take: 1 },
          },
        },
      },
    });

    const subtotalThb = items.reduce(
      (sum, item) => sum + item.product.priceThb * item.quantity,
      0
    );
    const shippingThb =
      subtotalThb === 0 || subtotalThb >= settings.freeShippingThresholdThb
        ? 0
        : settings.shippingFeeThb;

    return NextResponse.json({
      items,
      subtotalThb,
      shippingThb,
      totalThb: subtotalThb + shippingThb,
      shippingFeeThb: settings.shippingFeeThb,
      freeShippingThresholdThb: settings.freeShippingThresholdThb,
    });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดตะกร้าสินค้าได้");
  }
}

const addCartSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "กรุณาเข้าสู่ระบบก่อนเพิ่มรายการลงตะกร้า" },
        { status: 401 }
      );
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = addCartSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลสินค้าไม่ถูกต้อง" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
    });

    if (!product || product.status !== ProductStatus.AVAILABLE || product.stock < 1) {
      return NextResponse.json(
        { error: "วัตถุสะสมรายการนี้ถูกจองหรือจำหน่ายแล้ว" },
        { status: 409 }
      );
    }

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId: product.id } },
    });

    const nextQty = Math.min(product.stock, (existing?.quantity ?? 0) + parsed.data.quantity);

    const item = await prisma.cartItem.upsert({
      where: { userId_productId: { userId: user.id, productId: product.id } },
      update: { quantity: nextQty },
      create: { userId: user.id, productId: product.id, quantity: nextQty },
    });

    return NextResponse.json({
      item,
      cappedAtStock: nextQty === product.stock,
      message:
        product.stock === 1
          ? "เพิ่มรายการลงตะกร้าแล้ว (วัตถุสะสมชิ้นเดียวในระบบ)"
          : "เพิ่มรายการลงตะกร้าเรียบร้อยแล้ว",
    });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถเพิ่มสินค้าลงตะกร้าได้");
  }
}

const patchCartSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(20),
});

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = patchCartSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    if (parsed.data.quantity === 0) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId: parsed.data.productId },
      });
      return NextResponse.json({ ok: true });
    }

    const product = await prisma.product.findUnique({
      where: { id: parsed.data.productId },
    });
    if (
      !product ||
      product.status !== ProductStatus.AVAILABLE ||
      product.stock < parsed.data.quantity
    ) {
      return NextResponse.json(
        {
          error:
            product?.status !== ProductStatus.AVAILABLE
              ? "วัตถุสะสมรายการนี้ไม่พร้อมจำหน่ายแล้ว"
              : `สินค้าคงเหลือในคลังเพียง ${product?.stock ?? 0} ชิ้น`,
        },
        { status: 409 }
      );
    }

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId: user.id, productId: product.id } },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "ไม่พบรายการสินค้านี้ในตะกร้า" },
        { status: 404 }
      );
    }

    const item = await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: parsed.data.quantity },
    });

    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถปรับจำนวนสินค้าในตะกร้าได้");
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const productId = req.nextUrl.searchParams.get("productId");
    if (productId) {
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, productId },
      });
    } else {
      await prisma.cartItem.deleteMany({ where: { userId: user.id } });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถลบสินค้าออกจากตะกร้าได้");
  }
}
