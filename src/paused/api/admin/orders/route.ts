import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();
  } catch (e) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401 }
    );
  }

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true } },
      items: true,
      transactions: { orderBy: { createdAt: "desc" } },
    },
  });

  return NextResponse.json({ orders });
}
