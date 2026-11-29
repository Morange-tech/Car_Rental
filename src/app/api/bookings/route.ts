import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray, lt, gt, or } from "drizzle-orm";
import { db } from "@/db";
import { bookingExtras, bookings, extras, notifications, promoCodes, vehicles, auditLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { computeQuote, rentalDays, fromPence } from "@/lib/pricing";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { bookingReference } from "@/lib/utils";

const bodySchema = z.object({
  vehicleId: z.string().uuid(),
  pickupAt: z.string().min(10),
  returnAt: z.string().min(10),
  pickupLocation: z.string().min(3).max(120),
  returnLocation: z.string().min(3).max(120),
  extraIds: z.array(z.string().uuid()).max(12).default([]),
  promoCode: z.string().trim().max(32).optional().nullable(),
});

/** Creates a pending_payment booking after full server-side re-validation. */
export async function POST(req: NextRequest) {
  const rl = rateLimit(`bookings:${clientIp(req)}`, 20, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests — please wait a moment" }, { status: 429 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in to reserve" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the reservation details" }, { status: 400 });
  const { vehicleId, pickupAt, returnAt, pickupLocation, returnLocation, extraIds, promoCode } = parsed.data;

  const pickup = new Date(pickupAt);
  const ret = new Date(returnAt);
  if (isNaN(pickup.getTime()) || isNaN(ret.getTime())) {
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  }
  const days = rentalDays(pickup, ret);
  if (days < 1) return NextResponse.json({ error: "Return must be after pickup" }, { status: 400 });
  if (pickup.getTime() < Date.now() - 5 * 60_000) {
    return NextResponse.json({ error: "Pickup time has already passed" }, { status: 400 });
  }

  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  if (!vehicle.available) return NextResponse.json({ error: "This vehicle is currently off the road" }, { status: 409 });

  // Availability: reject overlapping live bookings for the same vehicle.
  const blocking = or(eq(bookings.status, "confirmed"), eq(bookings.status, "active"), eq(bookings.status, "pending_payment"));
  const overlapping = await db
    .select({ id: bookings.id, reference: bookings.reference })
    .from(bookings)
    .where(and(eq(bookings.vehicleId, vehicle.id), blocking, lt(bookings.pickupAt, ret), gt(bookings.returnAt, pickup)))
    .limit(1);
  if (overlapping.length > 0) {
    return NextResponse.json(
      { error: "Those dates are already reserved for this vehicle — try another window" },
      { status: 409 }
    );
  }

  const extraRows = extraIds.length
    ? await db.select().from(extras).where(and(inArray(extras.id, extraIds), eq(extras.active, true)))
    : [];

  let promoPercent: number | null = null;
  let promoApplied: string | null = null;
  if (promoCode) {
    const [promo] = await db.select().from(promoCodes).where(eq(promoCodes.code, promoCode.toUpperCase())).limit(1);
    if (promo && promo.active && (!promo.expiresAt || promo.expiresAt > new Date())) {
      promoPercent = promo.percentOff;
      promoApplied = promo.code;
    }
  }

  const quote = computeQuote({
    dailyRate: Number(vehicle.dailyRate),
    pickupAt: pickup,
    returnAt: ret,
    extras: extraRows.map((e) => ({
      id: e.id,
      name: e.name,
      pricePerDay: e.pricePerDay != null ? Number(e.pricePerDay) : null,
      priceFlat: e.priceFlat != null ? Number(e.priceFlat) : null,
    })),
    promoPercentOff: promoPercent,
    deposit: Number(vehicle.deposit),
  });

  try {
    const created = await db.transaction(async (tx) => {
      const [booking] = await tx
        .insert(bookings)
        .values({
          reference: bookingReference(),
          userId: user.id,
          vehicleId: vehicle.id,
          pickupLocation,
          returnLocation,
          pickupAt: pickup,
          returnAt: ret,
          status: "pending_payment",
          dailyRate: vehicle.dailyRate,
          days: quote.days,
          subtotal: fromPence(quote.subtotalPence),
          extrasTotal: fromPence(quote.extrasTotalPence),
          discountTotal: fromPence(quote.discountTotalPence),
          total: fromPence(quote.totalPence),
          depositAmount: fromPence(quote.depositPence),
          promoCode: promoApplied,
        })
        .returning();

      if (extraRows.length) {
        await tx.insert(bookingExtras).values(
          extraRows.map((e) => ({
            bookingId: booking.id,
            extraId: e.id,
            priceEach: e.pricePerDay ?? e.priceFlat ?? "0.00",
            quantity: e.pricePerDay != null ? quote.days : 1,
          }))
        );
      }
      await tx.insert(notifications).values({
        userId: user.id,
        title: "Reservation created — payment pending",
        body: `${vehicle.make} ${vehicle.model} is held for you (${booking.reference}). Complete payment within 30 minutes to secure it.`,
      });
      await tx.insert(auditLogs).values({
        userId: user.id,
        action: "booking.created",
        entity: "booking",
        entityId: booking.id,
        meta: { reference: booking.reference, totalPence: quote.totalPence },
      });
      return booking;
    });

    return NextResponse.json({ bookingId: created.id, reference: created.reference }, { status: 201 });
  } catch (err: unknown) {
    // 23P01 = exclusion constraint violation (concurrent double-booking attempt)
    const code = (err as { code?: string })?.code;
    if (code === "23P01") {
      return NextResponse.json(
        { error: "Those dates are already reserved for this vehicle — try another window" },
        { status: 409 }
      );
    }
    console.error("[bookings] create failed", err);
    return NextResponse.json({ error: "We could not complete the reservation — please try again" }, { status: 500 });
  }
}
