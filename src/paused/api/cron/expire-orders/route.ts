import { expireReservations } from "@/lib/reservations";

export const maxDuration = 60;
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(null, { status: 401 });
  }
  return Response.json({ expired: await expireReservations() }, { headers: { "Cache-Control": "no-store" } });
}
