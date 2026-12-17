import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ArtifactType3D, ConditionGrade, ProductStatus, ShowcaseTheme } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const patchProductSchema = z.object({
  nameTh: z.string().trim().min(2).max(200).optional(),
  nameEn: z.string().trim().min(2).max(200).optional(),
  subtitle: z.string().trim().max(260).optional().nullable(),
  categoryId: z.string().optional(),
  yearBE: z.number().int().optional().nullable(),
  yearCE: z.number().int().optional().nullable(),
  eraLabel: z.string().trim().max(120).optional(),
  edition: z.string().trim().max(200).optional().nullable(),
  makerOrMint: z.string().trim().max(200).optional(),
  country: z.string().trim().max(100).optional(),
  material: z.string().trim().max(200).optional(),
  dimensions: z.string().trim().max(160).optional(),
  weight: z.string().trim().max(120).optional().nullable(),
  serialNumber: z.string().trim().max(120).optional().nullable(),
  denomination: z.string().trim().max(120).optional().nullable(),
  signatures: z.string().trim().max(240).optional().nullable(),
  gradeInfo: z.string().trim().max(120).optional().nullable(),
  temple: z.string().trim().max(200).optional().nullable(),
  moldType: z.string().trim().max(200).optional().nullable(),
  consecrator: z.string().trim().max(200).optional().nullable(),
  defectNotes: z.string().trim().max(1000).optional().nullable(),
  conditionGrade: z.nativeEnum(ConditionGrade).optional(),
  conditionNote: z.string().trim().max(1000).optional(),
  history: z.string().trim().max(5000).optional(),
  provenanceNote: z.string().trim().max(3000).optional(),
  priceThb: z.number().int().min(0).optional(),
  stock: z.number().int().min(0).optional(),
  status: z.nativeEnum(ProductStatus).optional(),
  isFeatured: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isHeroShowcase: z.boolean().optional(),
  heroOrder: z.number().int().optional(),
  showcaseTheme: z.nativeEnum(ShowcaseTheme).optional(),
  showcaseScale: z.number().min(0.6).max(1.5).optional(),
  showcaseOffsetY: z.number().int().min(-120).max(120).optional(),
  showcaseCameraAngle: z.enum(["front", "back", "edge", "detail", "reset"]).optional(),
  showcaseCutoutUrl: z.string().trim().max(500).optional().nullable(),
  showcaseHeadlineTh: z.string().trim().max(80).optional().nullable(),
  showcaseSubwordTh: z.string().trim().max(80).optional().nullable(),
  showcaseHeadlineEn: z.string().trim().max(80).optional().nullable(),
  showcaseSubwordEn: z.string().trim().max(80).optional().nullable(),
  artifactType3D: z.nativeEnum(ArtifactType3D).optional(),
  modelGlbUrl: z.string().trim().max(500).optional().nullable(),
  authenticityStatus: z.enum(["UNATTACHED", "IN_HOUSE_INSPECTED", "CERTIFIED"]).optional(),
  addImage: z
    .object({
      url: z.string().min(1),
      highResUrl: z.string().min(1),
      role: z.string().default("detail"),
      altTh: z.string().default(""),
    })
    .optional(),
  removeImageId: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    actor = await requireAdmin();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Forbidden" }, { status: code });
  }

  try {
    const { id } = await context.params;
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = patchProductSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { addImage, removeImageId, ...fields } = parsed.data;

    if (removeImageId) {
      await prisma.productImage.deleteMany({
        where: { id: removeImageId, productId: id },
      });
    }

    if (addImage) {
      const count = await prisma.productImage.count({ where: { productId: id } });
      await prisma.productImage.create({
        data: {
          productId: id,
          url: addImage.url,
          highResUrl: addImage.highResUrl,
          role: addImage.role,
          altTh: addImage.altTh || "ภาพถ่ายวัตถุสะสม",
          displayOrder: count,
        },
      });
    }

    const updateData = {
      ...fields,
      ...(fields.modelGlbUrl !== undefined
        ? {
            artifactType3D: fields.modelGlbUrl
              ? ArtifactType3D.GLB_MODEL
              : fields.artifactType3D,
            is3DPhotoMapped: !fields.modelGlbUrl,
          }
        : {}),
    };

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        certificates: true,
      },
    });

    await logAudit({
      actor,
      action: "PRODUCT_UPDATED",
      entityType: "PRODUCT",
      entityId: product.id,
      summary: `อัปเดตข้อมูลสินค้า ${product.catalogCode} (${product.nameTh})`,
      metadata: { updatedKeys: Object.keys(parsed.data) },
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ product });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถอัปเดตข้อมูลสินค้าได้");
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  let actor;
  try {
    actor = await requireAdmin(["ADMIN", "CURATOR"]);
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Forbidden" }, { status: code });
  }

  try {
    const { id } = await context.params;
    // Archive instead of destructive delete if referenced by past orders
    const orderRefs = await prisma.orderItem.count({ where: { productId: id } });
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    if (orderRefs > 0) {
      await prisma.product.update({
        where: { id },
        data: { status: ProductStatus.ARCHIVED, stock: 0 },
      });
    } else {
      await prisma.product.delete({ where: { id } });
    }

    await logAudit({
      actor,
      action: orderRefs > 0 ? "PRODUCT_ARCHIVED" : "PRODUCT_DELETED",
      entityType: "PRODUCT",
      entityId: id,
      summary: `${orderRefs > 0 ? "จัดเก็บถาวร" : "ลบ"}สินค้า ${existing.catalogCode} (${existing.nameTh})`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ ok: true, archived: orderRefs > 0 });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถลบสินค้าได้");
  }
}
