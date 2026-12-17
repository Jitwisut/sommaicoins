import { facebookLink, phoneHref } from "@/lib/contact";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin, verifyCsrfOrigin, getClientIp } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { logAudit } from "@/lib/audit";
import { parseJsonBody, handleApiError } from "@/lib/api-helpers";

const settingsSchema = z
  .object({
    brandNameTh: z.string().trim().min(1).max(120),
    brandNameEn: z.string().trim().min(1).max(120),
    galleryAddress: z.string().trim().min(1).max(500),
    officeHours: z.string().trim().min(1).max(250),
    facebookUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (v) => !v || !!facebookLink(v),
        "กรุณาใส่ลิงก์ HTTPS ของเพจ Facebook หรือ m.me",
      )
      .transform(facebookLink),
    contactPhone: z
      .string()
      .trim()
      .max(30)
      .refine(
        (v) => !v || !!phoneHref(v),
        "กรุณาใส่เบอร์โทรศัพท์ไทย 9–10 หลัก หรือขึ้นต้นด้วย +66",
      ),
  })
  .partial()
  .strict();

async function readSettings() {
  const {
    brandNameTh,
    brandNameEn,
    galleryAddress,
    officeHours,
    facebookUrl,
    contactPhone,
  } = await getStoreSettings();
  return {
    brandNameTh,
    brandNameEn,
    galleryAddress,
    officeHours,
    facebookUrl,
    contactPhone,
  };
}
export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ settings: await readSettings() });
}

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  }
  let actor;
  try {
    actor = await requireAdmin([UserRole.ADMIN]);
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const bodyRes = await parseJsonBody(req);
    if (!bodyRes.ok) return bodyRes.response;

    const parsed = settingsSchema.safeParse(bodyRes.data);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message },
        { status: 400 },
      );
    }
    await prisma.$transaction(
      Object.entries(parsed.data).map(([key, value]) =>
        prisma.storeSetting.upsert({
          where: { key },
          update: { value },
          create: { key, value: value! },
        }),
      ),
    );
    revalidatePath("/", "layout");

    await logAudit({
      actor,
      action: "STORE_SETTINGS_UPDATED",
      entityType: "SETTINGS",
      summary: `อัปเดตการตั้งค่าร้านค้า (${Object.keys(parsed.data).join(", ")})`,
      ipAddress: await getClientIp(),
    });

    const settings = await readSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    return handleApiError(err, "ไม่สามารถบันทึกการตั้งค่าร้านค้าได้");
  }
}
