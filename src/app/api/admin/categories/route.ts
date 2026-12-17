import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const categorySchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().min(2).max(80),
  nameTh: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  description: z.string().trim().min(2).max(500),
  displayOrder: z.number().int().default(0),
  isVisible: z.boolean().default(true),
  curatorialNote: z.string().trim().max(1000).optional().nullable(),
});

export async function GET() {
  try {
    await requireAdmin();
  } catch (e) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401 }
    );
  }
  const categories = await prisma.category.findMany({
    orderBy: { displayOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return NextResponse.json({ categories });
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

    const parsed = categorySchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลหมวดหมู่ไม่ถูกต้อง" }, { status: 400 });
    }

    const { id, ...data } = parsed.data;
    const category = id
      ? await prisma.category.update({ where: { id }, data })
      : await prisma.category.create({ data });

    await logAudit({
      actor,
      action: id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED",
      entityType: "CATEGORY",
      entityId: category.id,
      summary: `${id ? "แก้ไข" : "สร้าง"}หมวดหมู่: ${category.nameTh}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ category });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถบันทึกหมวดหมู่ได้");
  }
}
