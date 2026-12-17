import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const articleSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().min(2).max(160),
  titleTh: z.string().trim().min(3).max(240),
  titleEn: z.string().trim().max(240).optional().nullable(),
  category: z.string().trim().min(2).max(100),
  eraTag: z.string().trim().max(80).optional().nullable(),
  coverImage: z.string().trim().max(500).optional().nullable(),
  excerpt: z.string().trim().min(10).max(1000),
  content: z.string().trim().min(20),
  isPublished: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const articles = await prisma.article.findMany({
    orderBy: { createdAt: "desc" },
    include: { author: { select: { fullName: true } } },
  });
  return NextResponse.json({ articles });
}

export async function POST(req: NextRequest) {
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

    const parsed = articleSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลบทความไม่ครบถ้วน" },
        { status: 400 }
      );
    }

    const { id, ...data } = parsed.data;
    const article = id
      ? await prisma.article.update({ where: { id }, data })
      : await prisma.article.create({
          data: { ...data, authorId: actor.id },
        });

    await logAudit({
      actor,
      action: id ? "ARTICLE_UPDATED" : "ARTICLE_CREATED",
      entityType: "ARTICLE",
      entityId: article.id,
      summary: `${id ? "แก้ไข" : "เผยแพร่"}บทความ: ${article.titleTh}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ article });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถบันทึกบทความได้");
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    actor = await requireAdmin(["ADMIN", "CURATOR"]);
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const art = await prisma.article.delete({ where: { id } });
    await logAudit({
      actor,
      action: "ARTICLE_DELETED",
      entityType: "ARTICLE",
      entityId: id,
      summary: `ลบบทความ: ${art.titleTh}`,
      ipAddress: await getClientIp(),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถลบบทความได้");
  }
}
