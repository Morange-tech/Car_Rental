import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { CalendarClock, MapPin, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { bookingExtras, bookings, extras, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDateTime } from "@/lib/utils";
import { CardForm } from "./card-form";

export const metadata: Metadata = { title: "Secure checkout", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/checkout/${id}`);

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
  if (booking.status !== "pending_payment") redirect(`/booking/${booking.id}`);

  const extraLines = await db
    .select({ name: extras.name, priceEach: bookingExtras.priceEach, quantity: bookingExtras.quantity })
    .from(bookingExtras)
    .innerJoin(extras, eq(bookingExtras.extraId, extras.id))
    .where(eq(bookingExtras.bookingId, booking.id));

  return (
    <div className="min-h-[100svh] bg-[#09090b] pt-16 text-alabaster lg:pt-[4.5rem]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
        {/* Order summary */}
        <section className="lg:col-span-7" aria-labelledby="summary-heading">
          <p className="eyebrow">Aurelia Motors · Checkout</p>
          <h1 id="summary-heading" className="mt-2 font-display text-3xl font-medium sm:text-4xl">
            Confirm your <span className="italic text-champagne-2">reservation</span>
          </h1>
          <p className="mt-2 text-[0.7rem] uppercase tracking-[0.25em] text-alabaster/45">Reference {booking.reference}</p>

          <div className="mt-6 flex gap-5 rounded-xl border border-steel bg-carbon/60 p-4">
            <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-lg sm:h-32 sm:w-52">
              <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="220px" className="object-cover" />
            </div>
            <div>
              <p className="text-[0.6rem] uppercase tracking-[0.22em] text-champagne-2">{vehicle.year} · {vehicle.location.split("—")[1]?.trim() ?? "Mayfair"}</p>
              <p className="mt-1 font-display text-xl text-alabaster">{vehicle.make} {vehicle.model}</p>
              <p className="mt-3 flex items-start gap-2 text-[0.78rem] leading-5 text-alabaster/65">
                <CalendarClock size={14} className="mt-0.5 shrink-0 text-champagne" aria-hidden="true" />
                {fmtDateTime(booking.pickupAt)} → {fmtDateTime(booking.returnAt)} · {booking.days} {booking.days === 1 ? "day" : "days"}
              </p>
              <p className="mt-1 flex items-start gap-2 text-[0.78rem] leading-5 text-alabaster/65">
                <MapPin size={14} className="mt-0.5 shrink-0 text-champagne" aria-hidden="true" />
                {booking.pickupLocation}{booking.returnLocation !== booking.pickupLocation ? ` → ${booking.returnLocation}` : ""}
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-2 border-t border-steel pt-5 text-sm text-alabaster/75">
            <div className="flex justify-between"><dt>{gbp(booking.dailyRate)} × {booking.days} days</dt><dd>{gbp(booking.subtotal, { decimals: 2 })}</dd></div>
            {Number(booking.extrasTotal) > 0 && (
              <div className="flex justify-between"><dt>Extras · {extraLines.map((l) => l.name).join(", ")}</dt><dd>{gbp(booking.extrasTotal, { decimals: 2 })}</dd></div>
            )}
            {Number(booking.discountTotal) > 0 && (
              <div className="flex justify-between text-emerald-300"><dt>Promo {booking.promoCode}</dt><dd>−{gbp(booking.discountTotal, { decimals: 2 })}</dd></div>
            )}
            <div className="flex items-baseline justify-between border-t border-steel pt-3">
              <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-alabaster/55">Total due now</dt>
              <dd className="font-display text-3xl text-champagne-2">{gbp(booking.total, { decimals: 2 })}</dd>
            </div>
            <p className="text-[0.72rem] text-alabaster/45">+ {gbp(booking.depositAmount, { decimals: 0 })} refundable deposit pre-authorised at handover — you will not be charged unless the vehicle returns late or with damage.</p>
          </dl>
        </section>

        {/* Payment panel */}
        <section className="lg:col-span-5" aria-labelledby="payment-heading">
          <h2 id="payment-heading" className="sr-only">Payment</h2>
          <div className="rounded-xl border border-white/12 bg-carbon p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
            <CardForm bookingId={booking.id} total={gbp(booking.total, { decimals: 2 })} />
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-[0.68rem] uppercase tracking-[0.2em] text-alabaster/40">
            <ShieldCheck size={13} className="text-emerald-400" aria-hidden="true" /> 256-bit TLS · card data never touches our database
          </p>
          <p className="mt-2 text-center text-[0.68rem] text-alabaster/35">
            <Link href="/dashboard/bookings" className="underline underline-offset-2 hover:text-alabaster/60">Pay later — keep my hold</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
