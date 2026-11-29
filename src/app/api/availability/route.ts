import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { bookings, vehicles } from "@/db/schema";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * Public availability: returns live (non-cancelled/completed) bookings for a
 * vehicle within a date window — used by the availability calendar. Read-only,
 * rate-limited, and deliberately does not expose customer identity.
 */
export async function GET(req: NextRequest) {
  const rl = rateLimit(`availability:${clientIp(req)}`, 120, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const url = new URL(req.url);
  const vehicleId = url.searchParams.get("vehicleId") ?? "";
  const from = new Date(url.searchParams.get("from") ?? "");
  const to = new Date(url.searchParams.get("to") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(vehicleId) || isNaN(from.getTime()) || isNaN(to.getTime())) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const [vehicle] = await db.select({ id: vehicles.id, available: vehicles.available }).from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });

  const rows = await db
    .select({ pickupAt: bookings.pickupAt, returnAt: bookings.returnAt })
    .from(bookings)
    .where(
      and(
        eq(bookings.vehicleId, vehicleId),
        inArray(bookings.status, ["pending_payment", "confirmed", "active"]),
        lt(bookings.pickupAt, to),
        gt(bookings.returnAt, from)
      )
    )
    .limit(80);

  return NextResponse.json({
    available: vehicle.available,
    booked: rows.map((r) => ({ start: r.pickupAt.toISOString(), end: r.returnAt.toISOString() })),
  });
}
