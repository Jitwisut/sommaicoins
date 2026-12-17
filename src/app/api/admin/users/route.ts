import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      _count: { select: { orders: true, inquiries: true } },
    },
  });
  return NextResponse.json({ users });
}

const patchUserSchema = z.object({
  id: z.string().min(1),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    // Only full ADMIN can change roles or deactivate accounts
    actor = await requireAdmin([UserRole.ADMIN]);
  } catch {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบระดับสูงสุด (ADMIN) เท่านั้นที่ปรับสิทธิ์ได้" },
      { status: 403 }
    );
  }

  try {
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = patchUserSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลไม่ถูกต้อง" }, { status: 400 });
    }

    if (parsed.data.id === actor.id && (parsed.data.isActive === false || (parsed.data.role && parsed.data.role !== UserRole.ADMIN))) {
      return NextResponse.json(
        { error: "ไม่สามารถปิดบัญชีหรือลดสิทธิ์บัญชีผู้ดูแลที่กำลังใช้งานอยู่ได้" },
        { status: 400 }
      );
    }

    const user = await prisma.user.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.role ? { role: parsed.data.role } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
        isActive: true,
      },
    });

    await logAudit({
      actor,
      action: "USER_ROLE_UPDATED",
      entityType: "USER",
      entityId: user.id,
      summary: `ปรับสิทธิ์/สถานะบัญชี ${user.email} → บทบาท ${user.role}, สถานะ ${user.isActive ? "ใช้งาน" : "ระงับ"}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ user });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถปรับสิทธิ์ผู้ใช้ได้");
  }
}
