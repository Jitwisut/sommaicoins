import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createSession, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, checkRateLimit } from "@/lib/api-helpers";

const registerSchema = z.object({
  email: z.string().trim().email("กรุณากรอกอีเมลให้ถูกต้อง").max(160),
  password: z
    .string()
    .min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร")
    .max(128),
  fullName: z.string().trim().min(2, "กรุณาระบุชื่อ-นามสกุล").max(120),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  try {
    const ipAddress = await getClientIp();
    const rl = checkRateLimit(`register:${ipAddress || "local"}`, 10, 15 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `สมัครสมาชิกบ่อยเกินกำหนด กรุณารอ ${rl.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = registerSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "อีเมลนี้ถูกใช้งานในระบบแล้ว กรุณาเข้าสู่ระบบ" },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(parsed.data.password),
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        role: true,
      },
    });

    await createSession(user.id, {
      userAgent: req.headers.get("user-agent"),
      ipAddress,
    });

    await logAudit({
      actor: user,
      action: "USER_REGISTER",
      entityType: "USER",
      entityId: user.id,
      summary: `สมัครสมาชิกใหม่: ${user.email}`,
      ipAddress,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "ไม่สามารถสมัครสมาชิกได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
