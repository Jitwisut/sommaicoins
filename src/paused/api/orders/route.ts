import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentMethod, PaymentStatus, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { initiatePromptPayPayment } from "@/lib/promptpay";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const createOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(120).optional(),
  buyNowProductId: z.string().optional(),
  addressId: z.string().optional(),
  shippingName: z.string().trim().min(2).max(120).optional(),
  shippingPhone: z.string().trim().min(8).max(30).optional(),
  shippingAddress: z.string().trim().min(10).max(500).optional(),
  shippingMethod: z
    .enum(["INSURED_EMS", "ARMORED_COURIER_BKK", "GALLERY_PICKUP"])
    .default("INSURED_EMS"),
  customerNote: z.string().trim().max(500).optional().or(z.literal("")),
});

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RK${y}${m}${d}-${rand}`;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      omit: { adminNote: true },
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        transactions: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดรายการคำสั่งซื้อได้");
  }
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการสั่งซื้อ" },
      { status: 401 }
    );
  }

  try {
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = createOrderSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลคำสั่งซื้อไม่ครบถ้วน" },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // 1. Idempotency check to prevent duplicate orders
    if (data.idempotencyKey) {
      const existingOrder = await prisma.order.findUnique({
        omit: { adminNote: true },
        where: { idempotencyKey: data.idempotencyKey },
        include: { items: true, transactions: true },
      });
      if (existingOrder) {
        if (existingOrder.userId === user.id) {
          return NextResponse.json({ order: existingOrder, deduplicated: true });
        }
        return NextResponse.json(
          { error: "รหัสอ้างอิงคำสั่งซื้อซ้ำ กรุณาลองใหม่อีกครั้ง" },
          { status: 409 }
        );
      }
    }

    // 2. Resolve shipping details
    let shippingName = data.shippingName || "";
    let shippingPhone = data.shippingPhone || "";
    let shippingAddress = data.shippingAddress || "";

    if (data.addressId) {
      const addr = await prisma.address.findFirst({
        where: { id: data.addressId, userId: user.id },
      });
      if (!addr) {
        return NextResponse.json(
          { error: "ไม่พบที่อยู่จัดส่งที่เลือก" },
          { status: 400 }
        );
      }
      shippingName = addr.recipientName;
      shippingPhone = addr.phone;
      shippingAddress = [
        addr.addressLine1,
        addr.addressLine2,
        `แขวง/ตำบล ${addr.subdistrict}`,
        `เขต/อำเภอ ${addr.district}`,
        addr.province,
        addr.postalCode,
      ]
        .filter(Boolean)
        .join(" ");
    } else if (data.shippingMethod === "GALLERY_PICKUP") {
      shippingName = shippingName || user.fullName;
      shippingPhone = shippingPhone || user.phone || "-";
      shippingAddress = "รับมอบด้วยตนเอง ณ หอสะสม รัตนกาล (นัดหมายล่วงหน้า)";
    }

    if (!shippingName || !shippingPhone || !shippingAddress) {
      return NextResponse.json(
        { error: "กรุณาระบุชื่อผู้รับ เบอร์โทร และที่อยู่จัดส่งให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const settings = await getStoreSettings();
    const orderNumber = generateOrderNumber();

    // 3. Atomic transaction: lock & decrement stock strictly inside PostgreSQL transaction
    // Prevents race conditions & double-selling of 1-of-1 collectibles!
    const order = await prisma.$transaction(async (tx) => {
      let cartIds: string[] = [];
      let lineItems: Array<{ productId: string; quantity: number }> = [];

      if (data.buyNowProductId) {
        lineItems = [{ productId: data.buyNowProductId, quantity: 1 }];
      } else {
        const cart = await tx.$queryRaw<Array<{ id: string; productId: string; quantity: number }>>`
          SELECT id, "productId", quantity FROM "CartItem" WHERE "userId" = ${user.id}
          ORDER BY "productId" FOR UPDATE`;
        cartIds = cart.map(row => row.id);
        lineItems = cart;
      }

      if (lineItems.length === 0) {
        throw new Error("EMPTY_CART");
      }

      const verifiedItems: Array<{
        productId: string;
        catalogCode: string;
        productName: string;
        unitPrice: number;
        quantity: number;
        imageUrl: string | null;
      }> = [];

      for (const li of lineItems) {
        // Atomic conditional update: only succeeds if AVAILABLE and stock >= quantity
        const updated = await tx.product.updateMany({
          where: {
            id: li.productId,
            status: ProductStatus.AVAILABLE,
            stock: { gte: li.quantity },
          },
          data: {
            stock: { decrement: li.quantity },
          },
        });

        if (updated.count === 0) {
          const prod = await tx.product.findUnique({
            where: { id: li.productId },
            select: { nameTh: true },
          });
          throw new Error(`OUT_OF_STOCK:${prod?.nameTh || li.productId}`);
        }

        const fresh = await tx.product.findUniqueOrThrow({
          where: { id: li.productId },
          include: { images: { orderBy: { displayOrder: "asc" }, take: 1 } },
        });

        // If unique item stock hit 0, immediately mark RESERVED to block concurrent buyers
        if (fresh.stock === 0) {
          await tx.product.update({
            where: { id: fresh.id },
            data: { status: ProductStatus.RESERVED },
          });
        }

        verifiedItems.push({
          productId: fresh.id,
          catalogCode: fresh.catalogCode,
          productName: fresh.nameTh,
          unitPrice: fresh.priceThb,
          quantity: li.quantity,
          imageUrl: fresh.images[0]?.url ?? null,
        });
      }

      // Server-side price calculation (never trusts client amounts)
      const subtotalThb = verifiedItems.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      );

      let shippingThb = 0;
      if (data.shippingMethod === "GALLERY_PICKUP") {
        shippingThb = 0;
      } else if (data.shippingMethod === "ARMORED_COURIER_BKK") {
        shippingThb = 450;
      } else {
        shippingThb =
          subtotalThb >= settings.freeShippingThresholdThb
            ? 0
            : settings.shippingFeeThb;
      }

      const insuranceThb = 0; // Included complimentary for heritage items
      const totalThb = subtotalThb + shippingThb + insuranceThb;

      const paymentInit = await initiatePromptPayPayment({
        orderNumber,
        amountThb: totalThb,
        promptPayId: settings.promptPayId,
      });

      const created = await tx.order.create({
        omit: { adminNote: true },
        data: {
          orderNumber,
          idempotencyKey: data.idempotencyKey || null,
          userId: user.id,
          status: OrderStatus.PENDING_PAYMENT,
          subtotalThb,
          shippingThb,
          insuranceThb,
          totalThb,
          shippingMethod: data.shippingMethod,
          shippingName,
          shippingPhone,
          shippingAddress,
          customerNote: data.customerNote || null,
          items: {
            create: verifiedItems,
          },
          transactions: {
            create: {
              provider: paymentInit.provider,
              method: PaymentMethod.PROMPTPAY_QR,
              status: PaymentStatus.PENDING,
              amountThb: totalThb,
              promptPayRef: paymentInit.promptPayRef,
              qrPayload: paymentInit.qrPayload,
              providerTxId: paymentInit.providerTxId,
            },
          },
        },
        include: {
          items: true,
          transactions: true,
        },
      });

      if (!data.buyNowProductId) {
        await tx.cartItem.deleteMany({ where: { userId: user.id, id: { in: cartIds } } });
      }

      return created;
    });

    const ipAddress = await getClientIp();
    await logAudit({
      actor: user,
      action: "ORDER_CREATED",
      entityType: "ORDER",
      entityId: order.id,
      summary: `สร้างคำสั่งซื้อ ${order.orderNumber} ยอดรวม ฿${order.totalThb.toLocaleString()} (${order.items.length} รายการ)`,
      metadata: { orderNumber: order.orderNumber, totalThb: order.totalThb },
      ipAddress,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "EMPTY_CART") {
        return NextResponse.json(
          { error: "ไม่มีรายการวัตถุสะสมในตะกร้า" },
          { status: 400 }
        );
      }
      if (err.message.startsWith("OUT_OF_STOCK:")) {
        const name = err.message.replace("OUT_OF_STOCK:", "");
        return NextResponse.json(
          {
            error: `ไม่สามารถดำเนินการได้ เนื่องจาก "${name}" ถูกจองหรือจำหน่ายให้ผู้ซื้อรายอื่นแล้ว`,
          },
          { status: 409 }
        );
      }
    }
    return handleApiError(err, "ไม่สามารถสร้างคำสั่งซื้อได้ในขณะนี้");
  }
}
