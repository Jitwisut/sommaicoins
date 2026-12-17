import { cancelPending, deadline, expireReservations } from "@/lib/reservations";
import { slipExists } from "@/lib/storage";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentStatus, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, isAdminRole, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { generatePromptPayQrSvg, generatePromptPayQrDataUrl } from "@/lib/promptpay";
import { getStoreSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const { orderNumber } = await context.params;
    await expireReservations(orderNumber);
    const order = await prisma.order.findUnique({
      omit: {adminNote:true},
      where: { orderNumber },
      include: {
        items: {
          include: {
            product: { select: { slug: true, catalogCode: true } },
          },
        },
        transactions: { orderBy: { createdAt: "desc" } },
        user: { select: { id: true, fullName: true, email: true, phone: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อนี้" }, { status: 404 });
    }

    if (order.userId !== user.id && !isAdminRole(user.role)) {
      return NextResponse.json({ error: "ไม่มีสิทธิ์เข้าถึงคำสั่งซื้อนี้" }, { status: 403 });
    }

    const latestTx = order.transactions[0];
    let qrSvg: string | null = null;
    let qrDataUrl: string | null = null;
    if (latestTx?.qrPayload) {
      [qrSvg, qrDataUrl] = await Promise.all([
        generatePromptPayQrSvg(latestTx.qrPayload),
        generatePromptPayQrDataUrl(latestTx.qrPayload),
      ]);
    }

    const settings = await getStoreSettings();

    return NextResponse.json({
      order,
      qrSvg,
      qrDataUrl,
      promptPayName: settings.promptPayName,
      promptPayId: settings.promptPayId,
      sandboxEnabled: false,
      expiresAt: order.status === "PENDING_PAYMENT" ? deadline(order.updatedAt) : null,
    });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดข้อมูลคำสั่งซื้อได้");
  }
}

const paymentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("submit_slip"),
    slipImageUrl: z.string().min(5).max(500),
  }),
  z.object({
    action: z.literal("sandbox_confirm"),
  }),
  z.object({
    action: z.literal("cancel"),
  }),
]);

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { orderNumber } = await context.params;
    await expireReservations(orderNumber);
    const order = await prisma.order.findUnique({
      omit: {adminNote:true},
      where: { orderNumber },
      include: { items: true, transactions: { orderBy: { createdAt: "desc" } } },
    });

    if (!order) {
      return NextResponse.json({ error: "ไม่พบคำสั่งซื้อนี้" }, { status: 404 });
    }
    if (order.userId !== user.id && !isAdminRole(user.role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = paymentActionSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "คำขอไม่ถูกต้อง" }, { status: 400 });
    }

    const latestTx = order.transactions[0];
    const ipAddress = await getClientIp();

    if (parsed.data.action === "submit_slip") {
      const slipImageUrl = parsed.data.slipImageUrl;
      if (!latestTx || !await slipExists(slipImageUrl,order.userId,orderNumber)) {
        return NextResponse.json(
          { error: "เส้นทางไฟล์หลักฐานการโอนไม่ถูกต้อง" },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        // Atomic state guard inside transaction
        const locked = await tx.order.updateMany({
          where: {
            id: order.id,
            status: OrderStatus.PENDING_PAYMENT, updatedAt: order.updatedAt,
          },
          data: { status: OrderStatus.SLIP_SUBMITTED },
        });
        if (locked.count === 0) {
          throw new Error("INVALID_ORDER_STATE");
        }
        if (latestTx) {
          await tx.paymentTransaction.update({
            where: { id: latestTx.id },
            data: {
              slipImageUrl, rejectionReason:null,
              status: PaymentStatus.AWAITING_VERIFICATION,
            },
          });
        }
        return tx.order.findUniqueOrThrow({
          omit: {adminNote:true},
          where: { id: order.id },
          include: { items: true, transactions: { orderBy: { createdAt: "desc" } } },
        });
      });

      await logAudit({
        actor: user,
        action: "PAYMENT_SLIP_SUBMITTED",
        entityType: "ORDER",
        entityId: order.id,
        summary: `ผู้ซื้อแนบหลักฐานการโอน PromptPay สำหรับ ${order.orderNumber}`,
        ipAddress,
      });

      return NextResponse.json({ order: updated });
    }

    if (parsed.data.action === "cancel") {
      // Atomic conditional transition INSIDE transaction prevents Double-Cancel Stock Inflation!
      const updated = await prisma.$transaction(async (tx) => {
        if (!await cancelPending(tx, order.id)) throw new Error("CANNOT_CANCEL");
        return tx.order.findUniqueOrThrow({
          omit: {adminNote:true},
          where: { id: order.id },
          include: { items: true, transactions: { orderBy: { createdAt: "desc" } } },
        });
      });

      await logAudit({
        actor: user,
        action: "ORDER_CANCELLED",
        entityType: "ORDER",
        entityId: order.id,
        summary: `ยกเลิกคำสั่งซื้อ ${order.orderNumber} และคืนสต็อกเข้าคลังเรียบร้อย`,
        ipAddress,
      });

      return NextResponse.json({ order: updated });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "INVALID_ORDER_STATE") {
        return NextResponse.json(
          { error: "คำสั่งซื้อนี้ถูกชำระ ยกเลิก หรือปิดรายการไปแล้ว" },
          { status: 409 }
        );
      }
      if (err.message === "CANNOT_CANCEL") {
        return NextResponse.json(
          { error: "ไม่สามารถยกเลิกคำสั่งซื้อที่ยืนยันชำระเงินหรือยกเลิกไปแล้วได้" },
          { status: 409 }
        );
      }
    }
    return handleApiError(err, "ไม่สามารถดำเนินการคำสั่งซื้อได้");
  }
}
