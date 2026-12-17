import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ArtifactType3D, ConditionGrade, ProductStatus, ShowcaseTheme } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const createProductSchema = z.object({
  catalogCode: z.string().trim().min(2).max(50),
  slug: z.string().trim().min(2).max(120),
  nameTh: z.string().trim().min(2).max(200),
  nameEn: z.string().trim().min(2).max(200),
  subtitle: z.string().trim().max(260).optional().nullable(),
  categoryId: z.string().min(1),
  yearBE: z.number().int().optional().nullable(),
  yearCE: z.number().int().optional().nullable(),
  eraLabel: z.string().trim().min(1).max(120),
  edition: z.string().trim().max(200).optional().nullable(),
  makerOrMint: z.string().trim().min(1).max(200),
  country: z.string().trim().min(1).max(100),
  material: z.string().trim().min(1).max(200),
  dimensions: z.string().trim().min(1).max(160),
  weight: z.string().trim().max(120).optional().nullable(),
  serialNumber: z.string().trim().max(120).optional().nullable(),
  denomination: z.string().trim().max(120).optional().nullable(),
  signatures: z.string().trim().max(240).optional().nullable(),
  gradeInfo: z.string().trim().max(120).optional().nullable(),
  temple: z.string().trim().max(200).optional().nullable(),
  moldType: z.string().trim().max(200).optional().nullable(),
  consecrator: z.string().trim().max(200).optional().nullable(),
  defectNotes: z.string().trim().max(1000).optional().nullable(),
  conditionGrade: z.nativeEnum(ConditionGrade).default(ConditionGrade.VERY_FINE),
  conditionNote: z.string().trim().min(2).max(1000),
  history: z.string().trim().min(5).max(5000),
  provenanceNote: z.string().trim().min(5).max(3000),
  priceThb: z.number().int().min(0),
  stock: z.number().int().min(0).default(1),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.AVAILABLE),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(true),
  isHeroShowcase: z.boolean().default(false),
  heroOrder: z.number().int().default(0),
  showcaseTheme: z.nativeEnum(ShowcaseTheme).default(ShowcaseTheme.SILVER_COIN),
  showcaseScale: z.number().min(0.6).max(1.5).default(1.0),
  showcaseOffsetY: z.number().int().min(-120).max(120).default(0),
  showcaseCameraAngle: z.enum(["front", "back", "edge", "detail", "reset"]).default("front"),
  showcaseCutoutUrl: z.string().trim().max(500).optional().nullable(),
  showcaseHeadlineTh: z.string().trim().max(80).optional().nullable(),
  showcaseSubwordTh: z.string().trim().max(80).optional().nullable(),
  showcaseHeadlineEn: z.string().trim().max(80).optional().nullable(),
  showcaseSubwordEn: z.string().trim().max(80).optional().nullable(),
  artifactType3D: z.nativeEnum(ArtifactType3D).default(ArtifactType3D.NONE),
  modelGlbUrl: z.string().trim().max(500).optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        highResUrl: z.string().min(1),
        role: z.string().default("front"),
        altTh: z.string().default(""),
      })
    )
    .optional(),
});

export async function GET() {
  try {
    await requireAdmin();
  } catch (e) {
    const code = e instanceof Error && e.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Forbidden" }, { status: code });
  }

  const products = await prisma.product.findMany({
    orderBy: [{ createdAt: "desc" }],
    include: {
      category: { select: { id: true, nameTh: true, slug: true } },
      images: { orderBy: { displayOrder: "asc" } },
      certificates: true,
    },
  });

  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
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

  const bodyRes = await parseJsonBody(req);
  if (!bodyRes.ok) return bodyRes.response;

  const parsed = createProductSchema.safeParse(bodyRes.data);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "ข้อมูลสินค้าไม่ถูกต้อง" },
      { status: 400 }
    );
  }

  const { images, ...fields } = parsed.data;

  try {
    const product = await prisma.product.create({
      data: {
        ...fields,
        is3DPhotoMapped: !fields.modelGlbUrl && fields.artifactType3D !== ArtifactType3D.NONE,
        images: images?.length
          ? {
              create: images.map((img, i) => ({
                url: img.url,
                highResUrl: img.highResUrl,
                role: img.role,
                altTh: img.altTh || fields.nameTh,
                displayOrder: i,
              })),
            }
          : undefined,
      },
      include: { category: true, images: true, certificates: true },
    });

    await logAudit({
      actor,
      action: "PRODUCT_CREATED",
      entityType: "PRODUCT",
      entityId: product.id,
      summary: `เพิ่มรายการวัตถุสะสมใหม่: ${product.catalogCode} — ${product.nameTh}`,
      ipAddress: await getClientIp(),
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถสร้างรายการสินค้าได้");
  }
}
