import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { MapPin, FileText, ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { bookingExtras, bookings, extras, payments, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDateTime, statusLabel, statusStyles, cn } from "@/lib/utils";
import { CancelBookingButton } from "@/components/dashboard/cancel-booking";

export const metadata: Metadata = { title: "Booking detail", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/bookings/${id}`);

  const [row] = await db
    .select({ booking: bookings, vehicle: vehicles })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(eq(bookings.id, id))
    .limit(1);
  if (!row) notFound();
  const { booking, vehicle } = row;
  const isOwner = booking.userId === user.id;
  const isStaff = user.role === "admin" || user.role === "staff";
  if (!isOwner && !isStaff) notFound();

  const [payment] = await db.select().from(payments).where(eq(payments.bookingId, booking.id)).limit(1);
  const extraLines = await db
    .select({ name: extras.name, priceEach: bookingExtras.priceEach, quantity: bookingExtras.quantity })
    .from(bookingExtras)
    .innerJoin(extras, eq(bookingExtras.extraId, extras.id))
    .where(eq(bookingExtras.bookingId, booking.id));

  const cancellable = ["pending_payment", "confirmed"].includes(booking.status);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard/bookings" className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-alabaster/50 hover:text-champagne">
          <ArrowLeft size={14} aria-hidden="true" /> All bookings
        </Link>
        <span className={cn("rounded-sm border px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.2em]", statusStyles[booking.status])}>
          {statusLabel[booking.status]}
        </span>
      </div>

      <div className="card-line overflow-hidden">
        <div className="grid md:grid-cols-5">
          <div className="relative min-h-44 md:col-span-2">
            <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
          </div>
          <div className="p-6 md:col-span-3">
            <p className="font-mono text-[0.7rem] text-alabaster/45">{booking.reference}</p>
            <h1 className="mt-1 font-display text-2xl text-alabaster">{vehicle.make} {vehicle.model}</h1>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="label">Pick-up</dt><dd className="font-medium text-alabaster">{fmtDateTime(booking.pickupAt)}</dd></div>
              <div><dt className="label">Return</dt><dd className="font-medium text-alabaster">{fmtDateTime(booking.returnAt)}</dd></div>
              <div className="sm:col-span-2"><dt className="label"><MapPin size={11} className="inline" aria-hidden="true" /> Route</dt><dd className="font-medium text-alabaster">{booking.pickupLocation}{booking.returnLocation !== booking.pickupLocation ? ` → ${booking.returnLocation}` : " (round trip)"}</dd></div>
            </dl>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Charges */}
        <div className="card-line p-6 lg:col-span-3">
          <h2 className="font-display text-lg text-alabaster">Charges</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex justify-between text-alabaster/65"><dt>{gbp(booking.dailyRate)} × {booking.days} {booking.days === 1 ? "day" : "days"}</dt><dd>{gbp(booking.subtotal, { decimals: 2 })}</dd></div>
            {extraLines.map((l) => (
              <div key={l.name} className="flex justify-between text-alabaster/65">
                <dt>{l.name} {l.quantity > 1 && <span className="text-alabaster/40">× {l.quantity}</span>}</dt>
                <dd>{gbp(Number(l.priceEach) * l.quantity, { decimals: 2 })}</dd>
              </div>
            ))}
            {Number(booking.extrasTotal) > 0 && <div className="flex justify-between border-t border-steel pt-1.5 text-alabaster/65"><dt>Extras subtotal</dt><dd>{gbp(booking.extrasTotal, { decimals: 2 })}</dd></div>}
            {Number(booking.discountTotal) > 0 && <div className="flex justify-between text-pine"><dt>Promo {booking.promoCode}</dt><dd>−{gbp(booking.discountTotal, { decimals: 2 })}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-steel pt-2"><dt className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-alabaster/55">Total</dt><dd className="font-display text-2xl text-alabaster">{gbp(booking.total, { decimals: 2 })}</dd></div>
            <div className="flex justify-between text-[0.72rem] text-alabaster/45"><dt>Refundable deposit (at handover)</dt><dd>{gbp(booking.depositAmount, { decimals: 0 })}</dd></div>
            {Number(booking.refundedAmount) > 0 && <div className="flex justify-between text-pine"><dt>Refunded</dt><dd>{gbp(booking.refundedAmount, { decimals: 2 })}</dd></div>}
          </dl>
        </div>

        {/* Payment + actions */}
        <div className="space-y-4 lg:col-span-2">
          <div className="card-line p-6">
            <h2 className="font-display text-lg text-alabaster">Payment</h2>
            {payment ? (
              <p className="mt-2 text-sm text-alabaster/65">Card ••{payment.cardLast4} · <span className="capitalize">{payment.status}</span><br /><span className="font-mono text-[0.7rem] text-alabaster/45">{payment.transactionRef}</span></p>
            ) : (
              <p className="mt-2 text-sm text-alabaster/55">No payment captured yet.</p>
            )}
            <Link href={`/dashboard/bookings/${booking.id}/invoice`} className="btn btn-outline mt-4 w-full !py-2.5 text-[0.7rem] uppercase tracking-[0.2em]">
              <FileText size={14} aria-hidden="true" /> View invoice
            </Link>
          </div>
          {cancellable && <CancelBookingButton bookingId={booking.id} />}
        </div>
      </div>
    </div>
  );
}
