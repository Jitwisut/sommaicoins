import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin } from "@/lib/auth";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const patchSchema = z.object({
  label: z.string().trim().min(1).max(60).optional(),
  recipientName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(8).max(30).optional(),
  addressLine1: z.string().trim().min(3).max(200).optional(),
  addressLine2: z.string().trim().max(200).optional().nullable(),
  subdistrict: z.string().trim().min(1).max(100).optional(),
  district: z.string().trim().min(1).max(100).optional(),
  province: z.string().trim().min(1).max(100).optional(),
  postalCode: z.string().trim().min(5).max(12).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const existing = await prisma.address.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบที่อยู่ดังกล่าว" }, { status: 404 });
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = patchSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    const address = await prisma.$transaction(async (tx) => {
      if (parsed.data.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id },
        data: parsed.data,
      });
    });

    return NextResponse.json({ address });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถแก้ไขที่อยู่ได้");
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await context.params;
    const deleted = await prisma.address.deleteMany({
      where: { id, userId: user.id },
    });
    if (deleted.count === 0) {
      return NextResponse.json({ error: "ไม่พบที่อยู่ดังกล่าว" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถลบที่อยู่ได้");
  }
}
