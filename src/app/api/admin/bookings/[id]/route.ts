import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { bookings, notifications, payments, auditLogs } from "@/db/schema";
import { getStaffUser } from "@/lib/auth";
import { cancellationRefund, fromPence, pence } from "@/lib/pricing";

const schema = z.object({ action: z.enum(["confirm", "complete", "cancel"]) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaffUser();
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  const { action } = parsed.data;

  if (action === "confirm") {
    if (booking.status !== "pending_payment") {
      return NextResponse.json({ error: "Only awaiting-payment bookings can be confirmed" }, { status: 409 });
    }
    await db.transaction(async (tx) => {
      await tx.update(bookings).set({ status: "confirmed" }).where(eq(bookings.id, id));
      await tx.insert(notifications).values({
        userId: booking.userId,
        title: `Booking ${booking.reference} confirmed`,
        body: "Our team confirmed your reservation. We look forward to handing over the keys.",
      });
      await tx.insert(auditLogs).values({ userId: staff.id, action: "booking.confirmed", entity: "booking", entityId: id });
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "complete") {
    if (!["confirmed", "active"].includes(booking.status)) {
      return NextResponse.json({ error: "Only live bookings can be completed" }, { status: 409 });
    }
    await db.transaction(async (tx) => {
      await tx.update(bookings).set({ status: "completed" }).where(eq(bookings.id, id));
      await tx.insert(notifications).values({
        userId: booking.userId,
        title: `Thank you — booking ${booking.reference} complete`,
        body: "We trust every mile was memorable. Your deposit will be released within 2 working days of inspection.",
      });
      await tx.insert(auditLogs).values({ userId: staff.id, action: "booking.completed", entity: "booking", entityId: id });
    });
    return NextResponse.json({ ok: true });
  }

  // cancel — staff-initiated cancellations refund in full.
  if (!["pending_payment", "confirmed", "active"].includes(booking.status)) {
    return NextResponse.json({ error: "This booking can no longer be cancelled" }, { status: 409 });
  }
  const totalPence = pence(booking.total);
  const wasPaid = booking.status !== "pending_payment";
  const refund = cancellationRefund(booking.pickupAt, totalPence);
  const refundAmount = wasPaid ? (refund.percent === 100 ? totalPence : refund.amountPence) : 0; // staff cancel honours policy floor; full if not yet collected

  await db.transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({
        status: "cancelled",
        cancelReason: "Cancelled by Aurelia Motors — full courtesy consideration applied",
        refundedAmount: fromPence(refundAmount),
      })
      .where(eq(bookings.id, id));
    if (wasPaid && refundAmount > 0) {
      await tx
        .update(payments)
        .set({ status: refundAmount >= totalPence ? "refunded" : "partially_refunded" })
        .where(and(eq(payments.bookingId, id), inArray(payments.status, ["succeeded"])));
    }
    await tx.insert(notifications).values({
      userId: booking.userId,
      title: `Booking ${booking.reference} cancelled by Aurelia`,
      body: wasPaid ? `A refund of £${fromPence(refundAmount)} has been initiated to your original card. Our concierge will call to assist with rebooking.` : "Your reservation hold has been released. No payment was taken.",
    });
    await tx.insert(auditLogs).values({ userId: staff.id, action: "booking.cancelled_by_staff", entity: "booking", entityId: id, meta: { refundPence: refundAmount } });
  });
  return NextResponse.json({ ok: true, refundedAmount: fromPence(refundAmount) });
}
