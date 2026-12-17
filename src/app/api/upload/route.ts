import { putFile, readFile, removePart } from "@/lib/storage";
import { partSize } from "@/lib/upload-client";
export const maxDuration = 60;
import path from "path";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentUser,
  isAdminRole,
  verifyCsrfOrigin,
  getClientIp,
} from "@/lib/auth";
import { checkRateLimit, verifyFileMagicBytes } from "@/lib/api-helpers";

const ALLOWED_BUCKETS: Record<
  string,
  { adminOnly: boolean; maxBytes: number; allowedExt: string[] }
> = {
  products: {
    adminOnly: true,
    maxBytes: 12 * 1024 * 1024,
    allowedExt: [".jpg", ".jpeg", ".png", ".webp"],
  },
  models: {
    adminOnly: true,
    maxBytes: 35 * 1024 * 1024,
    allowedExt: [".glb", ".gltf"],
  },
  certificates: {
    adminOnly: true,
    maxBytes: 12 * 1024 * 1024,
    allowedExt: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
  },
};

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "กรุณาเข้าสู่ระบบก่อนอัปโหลดไฟล์" },
      { status: 401 },
    );
  }

  const ip = (await getClientIp()) || user.id;
  const rl = checkRateLimit(`upload:${user.id}:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `อัปโหลดถี่เกินกำหนด กรุณารอ ${rl.retryAfterSec} วินาที` },
      { status: 429 },
    );
  }

  try {
    const formData = await req.formData();
    const bucket = String(formData.get("bucket") || "");
    const file = formData.get("file");

    if (bucket === "slips")
      return NextResponse.json(
        { error: "ไม่ได้เปิดรับชำระเงิน" },
        { status: 403 },
      );
    const rules =
      Object.hasOwn(ALLOWED_BUCKETS, bucket) && ALLOWED_BUCKETS[bucket];
    if (!rules) {
      return NextResponse.json(
        { error: "หมวดไฟล์ไม่ถูกต้อง" },
        { status: 400 },
      );
    }
    if (rules.adminOnly && !isAdminRole(user.role)) {
      return NextResponse.json(
        { error: "ไม่มีสิทธิ์อัปโหลดไฟล์ในหมวดนี้" },
        { status: 403 },
      );
    }
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "ไม่พบไฟล์ที่ต้องการอัปโหลด" },
        { status: 400 },
      );
    }
    const size = Number(formData.get("size") ?? file.size);
    const index = Number(formData.get("index") ?? 0);
    const uploadId = String(formData.get("uploadId") || crypto.randomUUID());
    if (
      !Number.isSafeInteger(size) ||
      size < 1 ||
      size > rules.maxBytes ||
      !Number.isInteger(index) ||
      index < 0 ||
      !/^[a-f0-9-]{36}$/.test(uploadId) ||
      file.size < 1 ||
      file.size !== Math.min(partSize, size - index * partSize)
    ) {
      return NextResponse.json(
        {
          error: `ไฟล์ต้องมีขนาดมากกว่า 0 และไม่เกิน ${Math.round(rules.maxBytes / 1024 / 1024)} MB`,
        },
        { status: 400 },
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!rules.allowedExt.includes(ext)) {
      return NextResponse.json(
        { error: `รองรับเฉพาะไฟล์สกุล ${rules.allowedExt.join(", ")}` },
        { status: 400 },
      );
    }

    const part = Buffer.from(await file.arrayBuffer());
    const prefix = `temporary/${user.id}/${bucket}/${uploadId}-${size}-`;
    if ((index + 1) * partSize < size) {
      await putFile(prefix + index, part);
      return NextResponse.json({ received: index });
    }
    const keys = Array.from({ length: index }, (_, i) => prefix + i);
    const bytes = Buffer.concat([
      ...(await Promise.all(keys.map(readFile))),
      part,
    ]);
    await Promise.allSettled(keys.map(removePart));
    if (bytes.length !== size)
      return NextResponse.json({ error: "ไฟล์ไม่ครบ" }, { status: 400 });
    if (!verifyFileMagicBytes(bytes, ext)) {
      return NextResponse.json(
        {
          error:
            "เนื้อหาไฟล์ไม่ตรงกับนามสกุลไฟล์ที่ระบุ (ปฏิเสธเพื่อความปลอดภัย)",
        },
        { status: 400 },
      );
    }

    const safeName = crypto.randomBytes(16).toString("hex") + ext;
    await putFile(bucket + "/" + safeName, bytes);
    return NextResponse.json({
      url: `/api/media/${bucket}/${safeName}`,
      fileName: safeName,
      size,
    });
  } catch (err) {
    console.error("Upload failed", err instanceof Error ? err.name : "unknown");
    return NextResponse.json(
      { error: "ไม่สามารถอัปโหลดไฟล์ได้" },
      { status: 500 },
    );
  }
}
