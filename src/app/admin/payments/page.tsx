import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq } from "drizzle-orm";
import { CreditCard, Undo2 } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, users, vehicles } from "@/db/schema";
import { gbp, fmtDateTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payments", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;
const STATUSES = ["all", "succeeded", "refunded", "partially_refunded", "failed"] as const;

const pill: Record<string, string> = {
  succeeded: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
  refunded: "border-red-400/35 bg-red-500/10 text-red-300",
  partially_refunded: "border-amber-400/35 bg-amber-500/10 text-amber-300",
  failed: "border-steel bg-steel text-titanium",
};

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const filter = (typeof sp.status === "string" && (STATUSES as readonly string[]).includes(sp.status) ? sp.status : "all") as (typeof STATUSES)[number];

  const rows = await db
    .select({ payment: payments, booking: bookings, customer: users, vehicle: vehicles })
    .from(payments)
    .innerJoin(bookings, eq(payments.bookingId, bookings.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(filter === "all" ? undefined : eq(payments.status, filter as "succeeded"))
    .orderBy(desc(payments.createdAt))
    .limit(100);

  const totals = rows.reduce(
    (acc, r) => {
      if (r.payment.status === "succeeded") acc.captured += Number(r.payment.amount);
      if (r.payment.status === "refunded") acc.refunded += Number(r.payment.amount);
      if (r.payment.status === "partially_refunded") acc.refunded += Number(r.booking.refundedAmount || 0);
      return acc;
    },
    { captured: 0, refunded: 0 }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Treasury</p>
          <h1 className="mt-1 font-display text-2xl text-alabaster">Payments</h1>
        </div>
        <div className="flex gap-4 text-right">
          <div>
            <p className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">Captured (shown)</p>
            <p className="font-display text-xl text-champagne">{gbp(totals.captured, { decimals: 2 })}</p>
          </div>
          <div>
            <p className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">Refunded (shown)</p>
            <p className="font-display text-xl text-red-300">{gbp(totals.refunded, { decimals: 2 })}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "all" ? "/admin/payments" : `/admin/payments?status=${s}`}
            aria-current={filter === s ? "page" : undefined}
            className={cn(
              "rounded-md border px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] transition-colors",
              filter === s ? "border-champagne bg-champagne text-obsidian" : "border-steel text-titanium hover:text-alabaster"
            )}
          >
            {s.replace("_", " ")}
          </Link>
        ))}
      </div>

      <div className="card-line overflow-x-auto">
        <table className="table-base min-w-[880px]">
          <thead>
            <tr>
              <th>Transaction</th><th>Customer</th><th>Booking</th><th>Vehicle</th>
              <th>Provider</th><th>Status</th><th>Date</th><th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ payment, booking, customer, vehicle }) => (
              <tr key={payment.id}>
                <td className="font-mono text-[0.7rem]">{payment.transactionRef}</td>
                <td>{customer.firstName} {customer.lastName}</td>
                <td><Link href={`/admin/bookings/${booking.id}`} className="font-mono text-[0.7rem] text-champagne hover:underline">{booking.reference}</Link></td>
                <td>{vehicle.make} {vehicle.model}</td>
                <td className="text-titanium">{payment.method} · demo-gateway{payment.cardLast4 ? ` ••${payment.cardLast4}` : ""}</td>
                <td><span className={cn("rounded-sm border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.14em]", pill[payment.status])}>{payment.status.replace("_", " ")}</span></td>
                <td className="whitespace-nowrap text-titanium">{fmtDateTime(payment.createdAt)}</td>
                <td className="text-right font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    {(payment.status === "refunded" || payment.status === "partially_refunded") && <Undo2 size={12} className="text-red-300" aria-hidden="true" />}
                    {gbp(payment.amount, { decimals: 2 })}
                  </span>
                  {payment.status === "partially_refunded" && Number(booking.refundedAmount) > 0 && (
                    <span className="block text-[0.62rem] text-red-300">{gbp(booking.refundedAmount, { decimals: 2 })} returned</span>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center">
                  <CreditCard size={24} className="mx-auto text-titanium/50" aria-hidden="true" />
                  <p className="mt-2 text-sm text-titanium">No {filter === "all" ? "" : filter.replace("_", " ")} transactions.</p>
                  <Link href="/admin/payments" className="mt-2 inline-block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-champagne hover:underline">Clear filter</Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[0.7rem] text-titanium">Card numbers are never stored — only the last four digits. Refunds are initiated from the booking detail view and reflected here.</p>
    </div>
  );
}
