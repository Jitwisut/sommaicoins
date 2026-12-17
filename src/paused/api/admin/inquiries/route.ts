import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { InquiryStatus } from "@prisma/client";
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
  const inquiries = await prisma.inquiry.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { nameTh: true, catalogCode: true, slug: true } },
    },
  });
  return NextResponse.json({ inquiries });
}

const replySchema = z.object({
  id: z.string().min(1),
  adminReply: z.string().trim().min(2).max(2000),
  status: z.nativeEnum(InquiryStatus).default(InquiryStatus.REPLIED),
});

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    actor = await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = replySchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลตอบกลับไม่ถูกต้อง" }, { status: 400 });
    }

    const inquiry = await prisma.inquiry.update({
      where: { id: parsed.data.id },
      data: {
        adminReply: parsed.data.adminReply,
        status: parsed.data.status,
        repliedAt: new Date(),
      },
    });

    await logAudit({
      actor,
      action: "INQUIRY_REPLIED",
      entityType: "INQUIRY",
      entityId: inquiry.id,
      summary: `ตอบกลับข้อสอบถามจาก ${inquiry.senderName} (${inquiry.subject})`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ inquiry });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถตอบกลับข้อความได้");
  }
}
