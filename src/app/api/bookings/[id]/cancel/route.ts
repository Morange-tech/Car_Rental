import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bookings, notifications, payments, auditLogs } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { cancellationRefund, fromPence, pence } from "@/lib/pricing";

const paramsSchema = z.object({ id: z.string().uuid() });
const bodySchema = z.object({ reason: z.string().trim().max(240).optional() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  const { id } = paramsSchema.parse(await params);
  const body = bodySchema.safeParse(await req.json().catch(() => ({})));
  const reason = body.success ? body.data.reason : undefined;

  const isStaff = user.role === "admin" || user.role === "staff";
  const scope = isStaff ? eq(bookings.id, id) : and(eq(bookings.id, id), eq(bookings.userId, user.id));
  const [booking] = await db.select().from(bookings).where(scope).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (!["pending_payment", "confirmed"].includes(booking.status)) {
    return NextResponse.json({ error: "This booking can no longer be cancelled" }, { status: 409 });
  }

  const refund = cancellationRefund(booking.pickupAt, pence(booking.total));
  const refunded = fromPence(refund.amountPence);
  const wasPaid = booking.status === "confirmed";

  await db.transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({ status: "cancelled", cancelReason: reason ?? (isStaff ? "Cancelled by Aurelia Motors" : "Cancelled by customer"), refundedAmount: wasPaid ? refunded : "0.00" })
      .where(eq(bookings.id, booking.id));
    if (wasPaid && refund.amountPence > 0) {
      const full = refund.amountPence >= pence(booking.total);
      await tx
        .update(payments)
        .set({ status: full ? "refunded" : "partially_refunded" })
        .where(and(eq(payments.bookingId, booking.id), eq(payments.status, "succeeded")));
    }
    await tx.insert(notifications).values({
      userId: booking.userId,
      title: `Booking ${booking.reference} cancelled`,
      body:
        refund.amountPence > 0
          ? `Refund of £${refunded} is being returned to your original card within 5 working days.`
          : "Per the cancellation policy, this booking is non-refundable within 24h of pick-up.",
    });
    await tx.insert(auditLogs).values({
      userId: user.id,
      action: "booking.cancelled",
      entity: "booking",
      entityId: booking.id,
      meta: { refundPercent: refund.percent, refundedPence: refund.amountPence, byStaff: isStaff },
    });
  });

  return NextResponse.json({ ok: true, refundPercent: refund.percent, refundedAmount: refunded });
}
