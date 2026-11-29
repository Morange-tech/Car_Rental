import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, inArray, and } from "drizzle-orm";
import { db } from "@/db";
import { extras, promoCodes, vehicles } from "@/db/schema";
import { computeQuote, rentalDays, fromPence } from "@/lib/pricing";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const bodySchema = z.object({
  vehicleId: z.string().uuid(),
  pickupAt: z.string().min(10),
  returnAt: z.string().min(10),
  extraIds: z.array(z.string().uuid()).max(12).default([]),
  promoCode: z.string().trim().max(32).optional().nullable(),
});

/** Public, estimate-only quote. The booking endpoint re-verifies everything. */
export async function POST(req: NextRequest) {
  const rl = rateLimit(`quote:${clientIp(req)}`, 60, 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many requests" }, { status: 429 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid quote request" }, { status: 400 });
  const { vehicleId, pickupAt, returnAt, extraIds, promoCode } = parsed.data;

  const pickup = new Date(pickupAt);
  const ret = new Date(returnAt);
  if (isNaN(pickup.getTime()) || isNaN(ret.getTime())) {
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  }
  const days = rentalDays(pickup, ret);
  if (days < 1) return NextResponse.json({ error: "Return must be after pickup" }, { status: 400 });

  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  if (!vehicle.available) return NextResponse.json({ error: "This vehicle is currently off the road" }, { status: 409 });

  const extraRows = extraIds.length
    ? await db.select().from(extras).where(and(inArray(extras.id, extraIds), eq(extras.active, true)))
    : [];

  let promoPercent: number | null = null;
  let promoMessage: string | null = null;
  let promoValid = false;
  if (promoCode) {
    const [promo] = await db.select().from(promoCodes).where(eq(promoCodes.code, promoCode.toUpperCase())).limit(1);
    if (promo && promo.active && (!promo.expiresAt || promo.expiresAt > new Date())) {
      promoPercent = promo.percentOff;
      promoValid = true;
      promoMessage = `${promo.code} — ${promo.percentOff}% applied`;
    } else if (promo) {
      promoMessage = "This code is no longer valid";
    } else {
      promoMessage = "Code not recognised";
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

  return NextResponse.json({
    days: quote.days,
    dailyRate: Number(vehicle.dailyRate),
    subtotal: Number(fromPence(quote.subtotalPence)),
    extrasTotal: Number(fromPence(quote.extrasTotalPence)),
    discount: Number(fromPence(quote.discountTotalPence)),
    total: Number(fromPence(quote.totalPence)),
    vat: Number(fromPence(quote.vatPence)),
    deposit: Number(fromPence(quote.depositPence)),
    extraLines: quote.extraLines.map((l) => ({ ...l, total: Number(fromPence(l.totalPence)) })),
    promoValid,
    promoMessage,
  });
}
