import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const certSchema = z.object({
  productId: z.string().min(1),
  issuerName: z.string().trim().min(2).max(160),
  certificateNo: z.string().trim().min(2).max(120),
  issuedDate: z.string().optional().nullable(),
  gradeOrVerdict: z.string().trim().min(2).max(160),
  documentUrl: z.string().trim().max(500).optional().nullable(),
  verificationUrl: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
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
  const certificates = await prisma.certificate.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: { select: { id: true, catalogCode: true, nameTh: true, slug: true } },
    },
  });
  return NextResponse.json({ certificates });
}

export async function POST(req: NextRequest) {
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
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = certSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json({ error: "ข้อมูลใบรับรองไม่ครบถ้วน" }, { status: 400 });
    }

    let parsedIssuedDate: Date | null = null;
    if (parsed.data.issuedDate) {
      const d = new Date(parsed.data.issuedDate);
      if (Number.isNaN(d.getTime())) {
        return NextResponse.json({ error: "รูปแบบวันที่ออกใบรับรองไม่ถูกต้อง" }, { status: 400 });
      }
      parsedIssuedDate = d;
    }

    const cert = await prisma.$transaction(async (tx) => {
      const created = await tx.certificate.create({
        data: {
          productId: parsed.data.productId,
          issuerName: parsed.data.issuerName,
          certificateNo: parsed.data.certificateNo,
          issuedDate: parsedIssuedDate,
          gradeOrVerdict: parsed.data.gradeOrVerdict,
          documentUrl: parsed.data.documentUrl || null,
          verificationUrl: parsed.data.verificationUrl || null,
          notes: parsed.data.notes || null,
        },
        include: { product: { select: { catalogCode: true, nameTh: true } } },
      });
      await tx.product.update({
        where: { id: parsed.data.productId },
        data: { authenticityStatus: "CERTIFIED" },
      });
      return created;
    });

    await logAudit({
      actor,
      action: "CERTIFICATE_ATTACHED",
      entityType: "CERTIFICATE",
      entityId: cert.id,
      summary: `แนบใบรับรอง ${cert.issuerName} เลขที่ ${cert.certificateNo} ให้สินค้า ${cert.product.catalogCode}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ certificate: cert }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถบันทึกใบรับรองได้");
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

    const cert = await prisma.certificate.findUnique({ where: { id } });
    if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.certificate.delete({ where: { id } });
      const remaining = await tx.certificate.count({
        where: { productId: cert.productId },
      });
      if (remaining === 0) {
        await tx.product.update({
          where: { id: cert.productId },
          data: { authenticityStatus: "UNATTACHED" },
        });
      }
    });

    await logAudit({
      actor,
      action: "CERTIFICATE_REMOVED",
      entityType: "CERTIFICATE",
      entityId: id,
      summary: `ลบเอกสารใบรับรองเลขที่ ${cert.certificateNo}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถลบใบรับรองได้");
  }
}
