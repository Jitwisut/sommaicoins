import { fulfillmentSteps } from "@/lib/order-flow";
import { cancelPending } from "@/lib/reservations";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentStatus, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const patchOrderSchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  trackingCarrier: z.string().trim().max(100).optional().nullable(),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  adminNote: z.string().trim().max(1000).optional().nullable(),
  reviewedSlip: z.string().max(500).optional(),
  paymentAction: z.enum(["verify", "reject"]).optional(),
  rejectionReason: z.string().trim().max(300).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    actor = await requireAdmin();
  } catch (e) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401 }
    );
  }

  try {
    const { id } = await context.params;
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = patchOrderSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const data = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`;
      const existing = await tx.order.findUnique({
        where: { id },
        include: { items: true, transactions: { orderBy: { createdAt: "desc" } } },
      });
      if (!existing) throw new Error("NOT_FOUND");

      const latestTx = existing.transactions[0];
      if (data.paymentAction) {
        if (data.status || existing.status !== "SLIP_SUBMITTED" ||
            !latestTx?.slipImageUrl || latestTx.slipImageUrl !== data.reviewedSlip ||
            latestTx.status !== "AWAITING_VERIFICATION" || latestTx.amountThb !== existing.totalThb) {
          throw new Error("INVALID_STATE");
        }
        const verified = data.paymentAction === "verify";
        await tx.paymentTransaction.update({
          where: { id: latestTx.id },
          data: verified
            ? { status: PaymentStatus.VERIFIED, verifiedById: actor.id, verifiedAt: new Date(), rejectionReason: null }
            : { status: PaymentStatus.FAILED, rejectionReason: data.rejectionReason || "ยอดโอนหรือหลักฐานไม่ตรงตามคำสั่งซื้อ" },
        });
        if (verified) {
          await tx.product.updateMany({
            where: { id: { in: existing.items.map(i => i.productId) }, stock: 0, status: ProductStatus.RESERVED },
            data: { status: ProductStatus.SOLD },
          });
        }
        await tx.order.update({
          where: { id }, data: verified ? { status: "PAID", paidAt: new Date() } : { status: "PENDING_PAYMENT" }
        });
      } else if (data.status === "CANCELLED") {
        if (!await cancelPending(tx, id)) throw new Error("INVALID_STATE");
      } else if (data.status) {
        const allowed = fulfillmentSteps(existing.status, existing.shippingMethod === "GALLERY_PICKUP");
        if (!allowed.includes(data.status) || !existing.paidAt || latestTx?.status !== "VERIFIED") {
          throw new Error("INVALID_STATE");
        }
        await tx.order.update({
          where: { id },
          data: {
            status: data.status,
            trackingCarrier: data.trackingCarrier,
            trackingNumber: data.trackingNumber,
            shippedAt: data.status === "SHIPPED" ? new Date() : undefined,
            deliveredAt: data.status === "DELIVERED" ? new Date() : undefined,
          },
        });
      } else if (data.adminNote === undefined && data.trackingNumber === undefined && data.trackingCarrier === undefined) {
        throw new Error("INVALID_STATE");
      }
      if (!data.status && !data.paymentAction || data.adminNote !== undefined) {
        await tx.order.update({ where: { id }, data: {
          adminNote: data.adminNote, trackingNumber: data.trackingNumber, trackingCarrier: data.trackingCarrier,
          ...(existing.status === "PENDING_PAYMENT" && !data.status && { updatedAt: existing.updatedAt }),
        } });
      }
      return tx.order.findUniqueOrThrow({
        where: { id },
        include: {
          user: { select: { id: true, fullName: true, email: true, phone: true } },
          items: true, transactions: { orderBy: { createdAt: "desc" } },
        },
      });
      });

    await logAudit({
      actor,
      action: data.paymentAction
        ? `PAYMENT_${data.paymentAction.toUpperCase()}`
        : "ORDER_UPDATED",
      entityType: "ORDER",
      entityId: updated.id,
      summary: `อัปเดตคำสั่งซื้อ ${updated.orderNumber} → สถานะ ${updated.status}${updated.trackingNumber ? ` (เลขพัสดุ ${updated.trackingNumber})` : ""}`,
      metadata: data,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "NOT_FOUND") {
        return NextResponse.json({ error: "ไม่พบคำสั่งซื้อ" }, { status: 404 });
      }
      if (err.message === "INVALID_STATE") {
        return NextResponse.json({ error: "สถานะหรือสลิปเปลี่ยนไป กรุณาโหลดรายการใหม่และตรวจสอบอีกครั้ง" }, { status: 409 });
      }
    }
    return handleApiError(err, "ไม่สามารถอัปเดตคำสั่งซื้อได้");
  }
}
