import { NextRequest, NextResponse } from "next/server";
import { revokeCurrentSession, verifyCsrfOrigin } from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
