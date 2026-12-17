import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

/**
 * Safely parse JSON request body without throwing unhandled 500 on malformed JSON.
 */
export async function parseJsonBody<T = unknown>(
  req: NextRequest
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  try {
    const data = (await req.json()) as T;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "รูปแบบข้อมูล JSON ไม่ถูกต้อง" },
        { status: 400 }
      ),
    };
  }
}

/**
 * Convert known Prisma errors (P2002 unique, P2025 not found, P2003 foreign key) into clean HTTP responses.
 */
export function handleApiError(err: unknown, fallbackMessage = "เกิดข้อผิดพลาดในระบบ"): NextResponse {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return NextResponse.json(
        { error: "ข้อมูลซ้ำกับรายการที่มีอยู่ในระบบแล้ว (รหัสหรือ Slug ซ้ำ)" },
        { status: 409 }
      );
    }
    if (err.code === "P2025") {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลรายการที่ต้องการดำเนินการ" },
        { status: 404 }
      );
    }
    if (err.code === "P2003") {
      return NextResponse.json(
        { error: "ข้อมูลอ้างอิงไม่ถูกต้องหรือไม่พบรายการที่เชื่อมโยง" },
        { status: 400 }
      );
    }
  }
  console.error("API error:", err);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

/**
 * In-memory Sliding-Window Rate Limiter for auth, inquiry, and upload endpoints.
 */
const buckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (buckets.get(key) || []).filter((ts) => ts > cutoff);

  if (existing.length >= limit) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  buckets.set(key, existing);

  // Periodic cleanup to prevent unbounded memory growth
  if (buckets.size > 2000) {
    for (const [k, list] of buckets.entries()) {
      const fresh = list.filter((ts) => ts > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Verify true binary Magic Bytes of uploaded files so disguised HTML/SVG/JS cannot bypass extension checks.
 */
export function verifyFileMagicBytes(bytes: Buffer, ext: string): boolean {
  if (bytes.length < 4) return false;
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case ".png":
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case ".webp":
      return (
        bytes.length >= 12 &&
        bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
        bytes.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".pdf":
      return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
    case ".glb":
      return bytes.subarray(0, 4).toString("ascii") === "glTF";
    case ".gltf": {
      try {
        const parsed = JSON.parse(bytes.toString("utf8"));
        return Boolean(parsed && typeof parsed === "object" && "asset" in parsed);
      } catch {
        return false;
      }
    }
    default:
      return false;
  }
}
