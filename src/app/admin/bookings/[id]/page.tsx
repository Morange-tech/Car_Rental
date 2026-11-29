import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { ArrowLeft, Mail, Phone, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { auditLogs, bookingExtras, bookings, extras, payments, users, vehicles } from "@/db/schema";
import { gbp, fmtDateTime, statusLabel, statusStyles, cn, maskEmail } from "@/lib/utils";
import { AdminBookingActions } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Booking detail", robots: { index: false } };

export default async function AdminBookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await db
    .select({ booking: bookings, vehicle: vehicles, customer: users })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(eq(bookings.id, id))
    .limit(1);
  if (!row) notFound();
  const { booking, vehicle, customer } = row;

  const paymentRows = await db.select().from(payments).where(eq(payments.bookingId, booking.id)).orderBy(desc(payments.createdAt));
  const extraLines = await db
    .select({ name: extras.name, priceEach: bookingExtras.priceEach, quantity: bookingExtras.quantity })
    .from(bookingExtras)
    .innerJoin(extras, eq(bookingExtras.extraId, extras.id))
    .where(eq(bookingExtras.bookingId, booking.id));
  const auditRows = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.entityId, booking.id))
    .orderBy(desc(auditLogs.createdAt))
    .limit(8);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/bookings" className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-titanium hover:text-champagne">
          <ArrowLeft size={14} aria-hidden="true" /> All bookings
        </Link>
        <span className={cn("rounded-sm border px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.2em]", statusStyles[booking.status])}>
          {statusLabel[booking.status]}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Booking */}
        <div className="card-line overflow-hidden lg:col-span-2">
          <div className="flex flex-wrap items-start gap-4 border-b border-steel p-5">
            <div className="relative h-24 w-40 shrink-0 overflow-hidden rounded-lg">
              <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="160px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[0.7rem] text-titanium">{booking.reference}</p>
              <p className="font-display text-xl text-alabaster">{vehicle.make} {vehicle.model}</p>
              <p className="mt-1 text-[0.78rem] text-titanium">{fmtDateTime(booking.pickupAt)} → {fmtDateTime(booking.returnAt)} · {booking.days} days</p>
              <p className="text-[0.78rem] text-titanium">{booking.pickupLocation}{booking.returnLocation !== booking.pickupLocation ? ` → ${booking.returnLocation}` : " (round trip)"}</p>
            </div>
            <Link href={`/fleet/${vehicle.slug}`} className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-titanium hover:text-champagne">View vehicle →</Link>
          </div>

          {/* Charges */}
          <div className="p-5">
            <h2 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-titanium">Charges</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-titanium"><dt>{gbp(booking.dailyRate)} × {booking.days} days</dt><dd>{gbp(booking.subtotal, { decimals: 2 })}</dd></div>
              {extraLines.map((l) => (
                <div key={l.name} className="flex justify-between text-titanium"><dt>{l.name} × {l.quantity}</dt><dd>{gbp(Number(l.priceEach) * l.quantity, { decimals: 2 })}</dd></div>
              ))}
              {Number(booking.discountTotal) > 0 && <div className="flex justify-between text-pine"><dt>Promo {booking.promoCode}</dt><dd>−{gbp(booking.discountTotal, { decimals: 2 })}</dd></div>}
              <div className="flex items-baseline justify-between border-t border-steel pt-2"><dt className="text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-titanium">Total</dt><dd className="font-display text-2xl text-champagne">{gbp(booking.total, { decimals: 2 })}</dd></div>
              <div className="flex justify-between text-[0.72rem] text-titanium"><dt>Deposit at handover</dt><dd>{gbp(booking.depositAmount, { decimals: 0 })}</dd></div>
              {Number(booking.refundedAmount) > 0 && <div className="flex justify-between text-pine"><dt>Refunded</dt><dd>{gbp(booking.refundedAmount, { decimals: 2 })}</dd></div>}
            </dl>
            {booking.cancelReason && (
              <p className="mt-3 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-[0.78rem] text-red-300">Cancellation note: {booking.cancelReason}</p>
            )}
          </div>
        </div>

        {/* Customer */}
        <div className="space-y-4">
          <div className="card-line p-5">
            <h2 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-titanium">Customer</h2>
            <p className="mt-2 font-display text-lg text-alabaster">{customer.firstName} {customer.lastName}</p>
            <p className="flex items-center gap-2 text-[0.8rem] text-titanium"><Mail size={13} aria-hidden="true" /> {maskEmail(customer.email)}</p>
            <p className="flex items-center gap-2 text-[0.8rem] text-titanium"><Phone size={13} aria-hidden="true" /> {customer.phone ?? "—"}</p>
            <p className="mt-2 text-[0.68rem] uppercase tracking-[0.16em] text-titanium">Licence {customer.licenseNumber ?? "not on file"}</p>
            <Link href={`/admin/customers/${customer.id}`} className="mt-3 inline-block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-champagne hover:underline">
              Full customer record →
            </Link>
            <p className="mt-3 flex items-start gap-1.5 border-t border-steel pt-3 text-[0.65rem] leading-4 text-titanium">
              <ShieldCheck size={12} className="mt-0.5 shrink-0 text-pine" aria-hidden="true" />
              Contact details are masked by default; access is audit-logged.
            </p>
          </div>

          {/* Payments */}
          <div className="card-line p-5">
            <h2 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-titanium">Payments</h2>
            {paymentRows.length === 0 ? (
              <p className="mt-2 text-sm text-titanium">No transactions captured.</p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {paymentRows.map((p) => (
                  <li key={p.id} className="rounded-md border border-steel bg-obsidian/60 p-3">
                    <div className="flex items-center justify-between text-[0.78rem]">
                      <span className="font-mono text-[0.68rem] text-titanium">{p.transactionRef}</span>
                      <span className="font-medium text-alabaster">{gbp(p.amount, { decimals: 2 })}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[0.68rem] text-titanium">
                      <span>Card ••{p.cardLast4} · {p.method} · demo-gateway</span>
                      <span className={cn("rounded-sm border px-1.5 py-0.5 uppercase tracking-[0.12em]", statusStyles[p.status === "succeeded" ? "confirmed" : p.status === "refunded" || p.status === "partially_refunded" ? "cancelled" : "pending_payment"])}>{p.status.replace("_", " ")}</span>
                    </div>
                    <p className="mt-1 text-[0.65rem] text-titanium">{fmtDateTime(p.createdAt)}</p>
                    {(p.status === "refunded" || p.status === "partially_refunded") && Number(booking.refundedAmount) > 0 && (
                      <p className="mt-1 text-[0.68rem] text-pine">Refund issued: {gbp(booking.refundedAmount, { decimals: 2 })} to card ••{p.cardLast4}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Actions */}
          <div className="card-line p-5">
            <h2 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-titanium">Actions</h2>
            <div className="mt-3">
              <AdminBookingActions bookingId={booking.id} status={booking.status} reference={booking.reference} />
            </div>
            <p className="mt-3 text-[0.65rem] leading-4 text-titanium">Confirm, complete and cancel transitions are validated server-side against the booking state machine and written to the audit log.</p>
          </div>
        </div>
      </div>

      {/* Audit trail */}
      <div className="card-line p-5">
        <h2 className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-titanium">Audit trail</h2>
        {auditRows.length === 0 ? (
          <p className="mt-2 text-sm text-titanium">No recorded actions for this booking.</p>
        ) : (
          <ul className="mt-3 space-y-1.5">
            {auditRows.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-steel/60 pb-1.5 text-[0.75rem]">
                <span className="font-mono text-[0.68rem] text-champagne">{a.action}</span>
                <span className="text-titanium">{fmtDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
