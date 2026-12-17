import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { parseJsonBody, handleApiError, checkRateLimit } from "@/lib/api-helpers";

const inquirySchema = z.object({
  productId: z.string().optional().nullable(),
  categorySlug: z.string().max(80).optional().nullable(),
  senderName: z.string().trim().min(2, "กรุณาระบุชื่อผู้ติดต่อ").max(120),
  senderEmail: z.string().trim().email("กรุณาระบุอีเมลให้ถูกต้อง").max(160),
  senderPhone: z.string().trim().max(30).optional().or(z.literal("")),
  subject: z.string().trim().min(2, "กรุณาระบุหัวข้อสอบถาม").max(200),
  message: z.string().trim().min(5, "กรุณากรอกรายละเอียดข้อความ").max(2000),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });
    }
    const inquiries = await prisma.inquiry.findMany({
      where: {
        OR: [{ userId: user.id }, { senderEmail: user.email }],
      },
      orderBy: { createdAt: "desc" },
      include: {
        product: { select: { nameTh: true, slug: true, catalogCode: true } },
      },
    });
    return NextResponse.json({ inquiries });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถโหลดข้อความสอบถามได้");
  }
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  try {
    const ip = await getClientIp();
    const rl = checkRateLimit(`inquiry:${ip || "local"}`, 10, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `ส่งข้อความถี่เกินกำหนด กรุณารอ ${rl.retryAfterSec} วินาที` },
        { status: 429 }
      );
    }

    const user = await getCurrentUser();
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = inquirySchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "กรุณากรอกข้อมูลให้ครบถ้วน" },
        { status: 400 }
      );
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        userId: user?.id ?? null,
        productId: parsed.data.productId || null,
        categorySlug: parsed.data.categorySlug || null,
        senderName: parsed.data.senderName,
        senderEmail: parsed.data.senderEmail,
        senderPhone: parsed.data.senderPhone || null,
        subject: parsed.data.subject,
        message: parsed.data.message,
      },
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถส่งข้อความสอบถามได้");
  }
}
