import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { db } from "@/db";
import { bookingExtras, bookings, extras, payments, users, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDate, fmtDateTime } from "@/lib/utils";
import { PrintButton } from "@/components/dashboard/print-button";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/dashboard/bookings/${id}/invoice`);

  const [row] = await db
    .select({ booking: bookings, vehicle: vehicles, customer: users })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(eq(bookings.id, id))
    .limit(1);
  if (!row) notFound();
  const { booking, vehicle, customer } = row;
  const isOwner = booking.userId === user.id;
  const isStaff = user.role === "admin" || user.role === "staff";
  if (!isOwner && !isStaff) notFound();

  const [payment] = await db.select().from(payments).where(eq(payments.bookingId, booking.id)).limit(1);
  const extraLines = await db
    .select({ name: extras.name, priceEach: bookingExtras.priceEach, quantity: bookingExtras.quantity })
    .from(bookingExtras)
    .innerJoin(extras, eq(bookingExtras.extraId, extras.id))
    .where(eq(bookingExtras.bookingId, booking.id));

  const invoiceNo = `INV-${booking.reference.slice(4)}-${new Date(booking.createdAt).getFullYear()}`;
  const subtotalNum = Number(booking.subtotal);
  const extrasNum = Number(booking.extrasTotal);
  const discountNum = Number(booking.discountTotal);
  const totalNum = Number(booking.total);
  const net = (totalNum / 1.2).toFixed(2);
  const vat = (totalNum - totalNum / 1.2).toFixed(2);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href={`/dashboard/bookings/${booking.id}`} className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-neutral-500 hover:text-champagne">
          <ArrowLeft size={14} aria-hidden="true" /> Booking
        </Link>
        <PrintButton />
      </div>

      {/* Invoice document */}
      <div className="bg-white p-8 text-[13px] text-neutral-800 shadow-sm ring-1 ring-black/5 print:shadow-none print:ring-0 sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-neutral-900 pb-6">
          <div>
            <p className="font-display text-2xl font-semibold tracking-[0.2em]">AURELIA</p>
            <p className="text-[0.6rem] font-semibold uppercase tracking-[0.35em] text-amber-700">Motors · Est. 1987</p>
            <p className="mt-3 text-[0.72rem] leading-5 text-neutral-500">
              Aurelia Motors Ltd<br />
              12 Berkeley Square, Mayfair, London W1J 6BR<br />
              020 7946 0000 · concierge@aureliamotors.co.uk<br />
              Registered in England No. 09841237 · VAT GB 412 9087 55
            </p>
          </div>
          <div className="text-right">
            <p className="font-display text-3xl font-medium">INVOICE</p>
            <p className="mt-1 font-mono text-sm">{invoiceNo}</p>
            <p className="text-[0.72rem] text-neutral-500">Issued {fmtDate(payment?.createdAt ?? booking.createdAt)}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.25em] text-neutral-400">Billed to</p>
            <p className="mt-1 font-semibold">{customer.firstName} {customer.lastName}</p>
            <p className="text-neutral-500">{customer.email}<br />{customer.phone ?? ""}</p>
          </div>
          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.25em] text-neutral-400">Reference</p>
            <p className="mt-1 font-mono">{booking.reference}</p>
            <p className="text-neutral-500">{fmtDateTime(booking.pickupAt)} → {fmtDateTime(booking.returnAt)}</p>
            <p className="text-neutral-500">{vehicle.year} {vehicle.make} {vehicle.model}</p>
          </div>
        </div>

        <table className="mt-8 w-full text-left">
          <thead>
            <tr className="border-b border-neutral-300 text-[0.62rem] uppercase tracking-[0.2em] text-neutral-400">
              <th className="py-2 pr-4">Description</th>
              <th className="py-2 pr-4 text-right">Qty</th>
              <th className="py-2 pr-4 text-right">Rate</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            <tr>
              <td className="py-2.5 pr-4">Vehicle hire — {vehicle.make} {vehicle.model} (VAT incl.)</td>
              <td className="py-2.5 pr-4 text-right">{booking.days} day{booking.days === 1 ? "" : "s"}</td>
              <td className="py-2.5 pr-4 text-right">{gbp(booking.dailyRate, { decimals: 2 })}</td>
              <td className="py-2.5 text-right">{gbp(subtotalNum, { decimals: 2 })}</td>
            </tr>
            {extraLines.map((l) => (
              <tr key={l.name}>
                <td className="py-2.5 pr-4">Extra — {l.name}</td>
                <td className="py-2.5 pr-4 text-right">{l.quantity}</td>
                <td className="py-2.5 pr-4 text-right">{gbp(l.priceEach, { decimals: 2 })}</td>
                <td className="py-2.5 text-right">{gbp(Number(l.priceEach) * l.quantity, { decimals: 2 })}</td>
              </tr>
            ))}
            {discountNum > 0 && (
              <tr className="text-emerald-700">
                <td className="py-2.5 pr-4">Member discount — {booking.promoCode}</td>
                <td className="py-2.5 pr-4 text-right">1</td>
                <td className="py-2.5 pr-4 text-right">—</td>
                <td className="py-2.5 text-right">−{gbp(discountNum, { decimals: 2 })}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <dl className="w-72 space-y-1.5 text-[0.8rem]">
            <div className="flex justify-between"><dt className="text-neutral-500">Net (ex VAT)</dt><dd>{gbp(net, { decimals: 2 })}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-500">VAT @ 20%</dt><dd>{gbp(vat, { decimals: 2 })}</dd></div>
            <div className="flex justify-between border-t-2 border-neutral-900 pt-2 text-base font-bold"><dt>Total paid</dt><dd>{gbp(totalNum, { decimals: 2 })}</dd></div>
          </dl>
        </div>

        <div className="mt-8 border-t border-neutral-200 pt-5 text-[0.68rem] leading-5 text-neutral-500">
          <p><strong className="text-neutral-700">Payment:</strong> {payment ? <>Card ••{payment.cardLast4} — {payment.transactionRef} — {payment.status}</> : "No payment captured for this booking."}</p>
          <p><strong className="text-neutral-700">Deposit:</strong> {gbp(booking.depositAmount, { decimals: 2 })} refunded to the same card within 2 working days of a satisfactory post-hire inspection.</p>
          <p className="mt-2">This invoice is issued by Aurelia Motors Ltd. Please quote the reference number in all correspondence. Route to concierge@aureliamotors.co.uk within 14 days for any billing enquiry.</p>
        </div>
      </div>
    </div>
  );
}
