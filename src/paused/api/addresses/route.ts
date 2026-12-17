import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin } from "@/lib/auth";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const addressSchema = z.object({
  label: z.string().trim().min(1).max(60).default("ที่อยู่จัดส่ง"),
  recipientName: z.string().trim().min(2, "กรุณาระบุชื่อผู้รับ").max(120),
  phone: z.string().trim().min(8, "กรุณาระบุเบอร์โทรศัพท์").max(30),
  addressLine1: z.string().trim().min(3, "กรุณาระบุบ้านเลขที่/ถนน").max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal("")),
  subdistrict: z.string().trim().min(1, "กรุณาระบุแขวง/ตำบล").max(100),
  district: z.string().trim().min(1, "กรุณาระบุเขต/อำเภอ").max(100),
  province: z.string().trim().min(1, "กรุณาระบุจังหวัด").max(100),
  postalCode: z.string().trim().min(5, "กรุณาระบุรหัสไปรษณีย์").max(12),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
  }
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = addressSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลที่อยู่ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const count = await prisma.address.count({ where: { userId: user.id } });
    const shouldBeDefault = parsed.data.isDefault || count === 0;

    const address = await prisma.$transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId: user.id,
          label: parsed.data.label,
          recipientName: parsed.data.recipientName,
          phone: parsed.data.phone,
          addressLine1: parsed.data.addressLine1,
          addressLine2: parsed.data.addressLine2 || null,
          subdistrict: parsed.data.subdistrict,
          district: parsed.data.district,
          province: parsed.data.province,
          postalCode: parsed.data.postalCode,
          isDefault: shouldBeDefault,
        },
      });
    });

    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถบันทึกที่อยู่ได้");
  }
}
