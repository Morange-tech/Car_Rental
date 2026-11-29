import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { bookings, notifications, payments, auditLogs } from "@/db/schema";
import { getSessionUser, audit } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

/**
 * Demo payment gateway. No real PSP is configured in this environment, so:
 *  - the card is validated structurally (Luhn) and authorised by this process;
 *  - test card 4242 4242 4242 4242 always authorises;
 *  - 4000 0000 0000 0002 always declines;
 *  - only the last 4 digits are persisted — never a PAN, CVC or track data.
 * The persistence model (payment row + booking transition in one transaction)
 * is exactly what a Stripe/Adyen webhook handler must do, so swapping the
 * gateway later does not touch business logic.
 */
const schema = z.object({
  bookingId: z.string().uuid(),
  cardName: z.string().trim().min(2).max(80),
  cardNumber: z.string().trim().min(12).max(23),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "MM/YY"),
  cvc: z.string().regex(/^\d{3,4}$/),
});

function luhnValid(num: string) {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = num.charCodeAt(i) - 48;
    if (d < 0 || d > 9) return false;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export async function POST(req: NextRequest) {
  const rl = rateLimit(`pay:${clientIp(req)}`, 12, 10 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please wait a few minutes" }, { status: 429 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid card details" }, { status: 400 });
  const { bookingId, cardNumber, expiry } = parsed.data;

  // Card authorisation (demo gateway)
  const digits = cardNumber.replace(/\s+/g, "");
  if (!luhnValid(digits)) return NextResponse.json({ error: "This card number appears invalid" }, { status: 402 });
  const [mm, yy] = expiry.split("/").map(Number);
  const expiryDate = new Date(2000 + yy, mm, 0, 23, 59, 59);
  if (expiryDate < new Date()) return NextResponse.json({ error: "This card has expired" }, { status: 402 });
  const last4 = digits.slice(-4);
  const declines = digits === "4000000000000002";
  const transactionRef = `TXN-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;

  // Ownership + state check — never trust the client about whose booking this is.
  const [booking] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, bookingId), eq(bookings.userId, user.id)))
    .limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (booking.status === "confirmed") {
    const [existing] = await db.select().from(payments).where(eq(payments.bookingId, booking.id)).limit(1);
    if (existing?.status === "succeeded") {
      return NextResponse.json({ ok: true, reference: booking.reference, alreadyPaid: true });
    }
  }
  if (booking.status !== "pending_payment") {
    return NextResponse.json({ error: "This booking is not awaiting payment" }, { status: 409 });
  }

  if (declines) {
    await db.insert(payments).values({
      bookingId: booking.id,
      amount: booking.total,
      method: "card",
      status: "failed",
      cardLast4: last4,
      transactionRef,
    });
    await audit(user.id, "payment.declined", "booking", booking.id, { transactionRef });
    return NextResponse.json({ error: "Your bank declined the authorisation (test decline ••0002). Please try another card." }, { status: 402 });
  }

  class AlreadyPaid extends Error {}
  return await db.transaction(async (tx) => {
    // Atomic claim: exactly one request may move pending_payment → confirmed.
    // Concurrent duplicate captures are impossible because the competing
    // transaction's guarded UPDATE matches zero rows and rolls back.
    const claimed = await tx
      .update(bookings)
      .set({ status: "confirmed" })
      .where(and(eq(bookings.id, booking.id), eq(bookings.status, "pending_payment")))
      .returning({ id: bookings.id });
    if (claimed.length === 0) throw new AlreadyPaid();

    await tx.insert(payments).values({
      bookingId: booking.id,
      amount: booking.total,
      method: "card",
      status: "succeeded",
      cardLast4: last4,
      transactionRef,
    });
    await tx.insert(notifications).values({
      userId: user.id,
      title: `Booking ${booking.reference} confirmed`,
      body: "Payment received. Your vehicle will be prepared, charged, detailed and awaiting you at the agreed handover time.",
    });
    await tx.insert(auditLogs).values({
      userId: user.id,
      action: "payment.succeeded",
      entity: "booking",
      entityId: booking.id,
      meta: { transactionRef, amountPence: Math.round(Number(booking.total) * 100) },
    });
  }).catch((err: unknown) => {
    if (err instanceof AlreadyPaid) return "already";
    throw err;
  }).then((result) => {
    if (result === "already") {
      return NextResponse.json({ ok: true, reference: booking.reference, alreadyPaid: true });
    }
    return NextResponse.json({ ok: true, reference: booking.reference });
  });
}
