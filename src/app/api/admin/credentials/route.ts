import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, SESSION_COOKIE_NAME } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { checkRateLimit, parseJsonBody } from "@/lib/api-helpers";

const schema = z.object({
  email: z.string().trim().email().max(254).toLowerCase(),
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(16).max(128),
}).strict();

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) return fail("Forbidden", 403);
  const actor = await requireAdmin(["ADMIN"]).catch(() => null);
  if (!actor) return fail("Forbidden", 403);
  const body = await parseJsonBody(req);
  if (!body.ok) return body.response;
  const parsed = schema.safeParse(body.data);
  if (!parsed.success) return fail("ตรวจสอบอีเมลและรหัสผ่านใหม่ 16–128 ตัวอักษร", 400);
  const { email, currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) return fail("กรุณาใช้รหัสผ่านใหม่ที่ต่างจากเดิม", 400);
  if (!checkRateLimit("credentials:" + actor.id, 8, 15 * 60_000).allowed)
    return fail("ลองใหม่อีกครั้งใน 15 นาที", 429);

  try {
    const account = await prisma.user.findUnique({
      where: { id: actor.id },
      select: { passwordHash: true },
    });
    if (!account || !verifyPassword(currentPassword, account.passwordHash))
      return fail("รหัสผ่านปัจจุบันไม่ถูกต้อง", 400);

    const passwordHash = hashPassword(newPassword);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: actor.id, passwordHash: account.passwordHash, isActive: true, role: "ADMIN" },
        data: { email, passwordHash },
        select: { id: true },
      }),
      prisma.session.deleteMany({ where: { userId: actor.id } }),
      prisma.auditLog.create({
        data: {
          actorId: actor.id, actorEmail: actor.email, actorRole: actor.role,
          action: "ADMIN_CREDENTIALS_CHANGED", entityType: "USER", entityId: actor.id,
          summary: "เปลี่ยนข้อมูลเข้าสู่ระบบและออกจากระบบทุกอุปกรณ์",
        },
      }),
    ]);
    const response = NextResponse.json({ ok: true });
    response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002")
      return fail("อีเมลนี้ถูกใช้งานแล้ว", 409);
    return fail("เปลี่ยนข้อมูลไม่สำเร็จ กรุณาลองใหม่", 500);
  }
}
