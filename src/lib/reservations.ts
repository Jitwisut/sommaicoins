import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export function deadline(since: Date) {
  const minutes = Number(process.env.RESERVATION_MINUTES || 60);
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440)
    throw new Error("Invalid RESERVATION_MINUTES");
  return new Date(since.getTime() + minutes * 60_000);
}

export async function cancelPending(
  tx: Prisma.TransactionClient,
  id: string,
  cutoff?: Date,
) {
  const changed = await tx.order.updateMany({
    where: {
      id,
      status: "PENDING_PAYMENT",
      paidAt: null,
      ...(cutoff && { updatedAt: { lte: cutoff } }),
    },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });
  if (!changed.count) return false;
  const items = await tx.orderItem.findMany({
    where: { orderId: id },
    orderBy: { productId: "asc" },
  });
  for (const item of items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
    await tx.product.updateMany({
      where: { id: item.productId, status: "RESERVED" },
      data: { status: "AVAILABLE" },
    });
  }
  await tx.paymentTransaction.updateMany({
    where: { orderId: id, status: "PENDING" },
    data: { status: "FAILED" },
  });
  return true;
}

export async function expireReservations(orderNumber?: string) {
  const cutoff = new Date(Date.now() - deadline(new Date(0)).getTime());
  const orders = await prisma.order.findMany({
    where: {
      orderNumber,
      status: "PENDING_PAYMENT",
      paidAt: null,
      updatedAt: { lte: cutoff },
    },
    select: { id: true },
    take: 100,
    orderBy: { updatedAt: "asc" },
  });
  let expired = 0;
  for (const { id } of orders) {
    if (await prisma.$transaction((tx) => cancelPending(tx, id, cutoff)))
      expired++;
  }
  return expired;
}
