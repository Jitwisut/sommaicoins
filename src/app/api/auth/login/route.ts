import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { isAdminRole, createSession, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, checkRateLimit } from "@/lib/api-helpers";

const loginSchema = z.object({
  email: z.string().trim().email("กรุณากรอกอีเมลให้ถูกต้อง"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const ipAddress = await getClientIp();
    const rl = checkRateLimit(`login:${ipAddress || "local"}`, 20, 15 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอ ${rl.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = loginSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !isAdminRole(user.role) || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "บัญชีผู้ใช้งานนี้ถูกระงับชั่วคราว กรุณาติดต่อหอสะสม" },
        { status: 403 }
      );
    }

    await createSession(user.id, {
      userAgent: req.headers.get("user-agent"),
      ipAddress,
    });

    await logAudit({
      actor: { id: user.id, email: user.email, role: user.role },
      action: "USER_LOGIN",
      entityType: "USER",
      entityId: user.id,
      summary: `เข้าสู่ระบบ: ${user.email}`,
      ipAddress,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ" },
      { status: 500 }
    );
  }
}
