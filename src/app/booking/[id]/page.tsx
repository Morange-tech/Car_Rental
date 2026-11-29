import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { CheckCircle2, Circle, Clock, MapPin, Receipt, XCircle, FileText } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDateTime, statusLabel, cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Your booking", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function BookingConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/booking/${id}`);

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
  const isCancelled = booking.status === "cancelled";
  const isPending = booking.status === "pending_payment";
  const paid = payment?.status === "succeeded" || payment?.status === "refunded" || payment?.status === "partially_refunded";

  const steps = [
    { label: "Reservation created", done: true },
    { label: "Payment authorised", done: paid && !isCancelled },
    { label: "Vehicle prepared", done: false },
    { label: "On the road", done: booking.status === "active" || booking.status === "completed" },
    { label: "Returned & inspected", done: booking.status === "completed" },
  ];
  const currentStep = isCancelled ? 0 : steps.filter((s) => s.done).length;

  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-6 lg:py-14">
        {/* Header */}
        <div className="text-center">
          {isCancelled ? (
            <XCircle size={46} strokeWidth={1.4} className="mx-auto text-red-500" aria-hidden="true" />
          ) : isPending ? (
            <Clock size={46} strokeWidth={1.4} className="mx-auto text-amber-500" aria-hidden="true" />
          ) : (
            <CheckCircle2 size={46} strokeWidth={1.4} className="mx-auto text-pine" aria-hidden="true" />
          )}
          <p className="eyebrow mt-4">{statusLabel[booking.status]}</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-alabaster sm:text-5xl">{booking.reference}</h1>
          <p className="mt-2 text-sm text-alabaster/55">
            {isCancelled
              ? `Cancelled${Number(booking.refundedAmount) > 0 ? ` — £${gbp(booking.refundedAmount, { decimals: 2 }).slice(1)} returned to your card` : " — no refund due under the policy"}`
              : isPending
                ? "Your vehicle is held — complete payment to guarantee the reservation."
                : "A confirmation has been added to your dashboard. Our concierge will call 24h before handover."}
          </p>
          {isPending && (
            <Link href={`/checkout/${booking.id}`} className="btn btn-gold mt-5 !px-8 !py-3 text-[0.8rem] uppercase tracking-[0.22em]">
              Complete payment — {gbp(booking.total, { decimals: 2 })}
            </Link>
          )}
        </div>

        {/* Timeline */}
        {!isCancelled && (
          <ol className="mt-10 flex flex-wrap items-center justify-center gap-y-3" aria-label="Booking progress">
            {steps.map((step, i) => {
              const done = i < currentStep;
              const current = i === currentStep - 1;
              return (
                <li key={step.label} className="flex items-center">
                  <span className="flex items-center gap-2">
                    {done ? <CheckCircle2 size={16} className="text-champagne" aria-hidden="true" /> : <Circle size={16} className="text-alabaster/20" aria-hidden="true" />}
                    <span className={cn("text-[0.68rem] uppercase tracking-[0.14em]", done ? "font-semibold text-alabaster" : "text-alabaster/40")}>{step.label}</span>
                  </span>
                  {i < steps.length - 1 && <span className="mx-3 hidden h-px w-8 bg-steel sm:block" aria-hidden="true" />}
                </li>
              );
            })}
          </ol>
        )}

        {/* Detail card */}
        <div className="card-line mt-8 grid overflow-hidden md:grid-cols-5">
          <div className="relative min-h-48 md:col-span-2">
            <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" />
          </div>
          <div className="p-6 md:col-span-3">
            <p className="text-[0.6rem] uppercase tracking-[0.22em] text-champagne">{vehicle.year}</p>
            <p className="mt-1 font-display text-2xl text-alabaster">{vehicle.make} {vehicle.model}</p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="label">Pick-up</dt><dd className="font-medium text-alabaster">{fmtDateTime(booking.pickupAt)}</dd></div>
              <div><dt className="label">Return</dt><dd className="font-medium text-alabaster">{fmtDateTime(booking.returnAt)}</dd></div>
              <div className="sm:col-span-2"><dt className="label"><MapPin size={11} className="inline" aria-hidden="true" /> Route</dt><dd className="font-medium text-alabaster">{booking.pickupLocation}{booking.returnLocation !== booking.pickupLocation ? ` → ${booking.returnLocation}` : " (round trip)"}</dd></div>
              <div><dt className="label">Total</dt><dd className="font-display text-xl text-alabaster">{gbp(booking.total, { decimals: 2 })}</dd></div>
              <div><dt className="label">Deposit</dt><dd className="font-medium text-alabaster">{gbp(booking.depositAmount, { decimals: 0 })} · at handover</dd></div>
              {payment && <div className="sm:col-span-2"><dt className="label">Payment</dt><dd className="font-medium text-alabaster">Card ••{payment.cardLast4} · {payment.status} · <span className="font-mono text-xs">{payment.transactionRef}</span></dd></div>}
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/dashboard/bookings" className="btn btn-primary !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]"><Receipt size={15} aria-hidden="true" /> My bookings</Link>
          <Link href={`/dashboard/bookings/${booking.id}/invoice`} className="btn btn-outline !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]"><FileText size={15} aria-hidden="true" /> Invoice</Link>
          <Link href="/fleet" className="btn btn-outline !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">Back to the fleet</Link>
        </div>
      </div>
    </div>
  );
}
