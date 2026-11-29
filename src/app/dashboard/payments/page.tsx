import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { CreditCard } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDate } from "@/lib/utils";
import { EmptyState } from "@/lib/utils";

export const metadata: Metadata = { title: "Payment history", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await requireUser("/dashboard/payments");

  const rows = await db
    .select({ payment: payments, booking: bookings, vehicle: vehicles })
    .from(payments)
    .innerJoin(bookings, eq(payments.bookingId, bookings.id))
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(eq(bookings.userId, user.id))
    .orderBy(desc(payments.createdAt));

  return (
    <div>
      <p className="eyebrow">Accounts</p>
      <h1 className="mt-1.5 font-display text-3xl font-medium tracking-tight text-alabaster">Payment history</h1>

      {rows.length === 0 ? (
        <div className="mt-6"><EmptyState title="No payments yet" body="Every authorised and refunded payment appears here, with references for your records." /></div>
      ) : (
        <div className="card-line mt-6 overflow-x-auto">
          <table className="table-base min-w-[640px]">
            <thead>
              <tr><th>Date</th><th>Booking</th><th>Vehicle</th><th>Method</th><th>Status</th><th className="text-right">Amount</th></tr>
            </thead>
            <tbody>
              {rows.map(({ payment, booking, vehicle }) => (
                <tr key={payment.id}>
                  <td>{fmtDate(payment.createdAt)}</td>
                  <td><Link href={`/dashboard/bookings/${booking.id}`} className="font-mono text-[0.72rem] text-champagne hover:underline">{booking.reference}</Link></td>
                  <td>{vehicle.make} {vehicle.model}</td>
                  <td className="flex items-center gap-1.5"><CreditCard size={13} className="text-alabaster/40" aria-hidden="true" />••{payment.cardLast4}</td>
                  <td className="capitalize">{payment.status.replace("_", " ")}</td>
                  <td className="text-right font-medium">{gbp(payment.amount, { decimals: 2 })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
