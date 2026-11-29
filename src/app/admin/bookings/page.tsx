import Link from "next/link";
import type { Metadata } from "next";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { bookings, users, vehicles } from "@/db/schema";
import { gbp, fmtDateTime, statusLabel, statusStyles, cn } from "@/lib/utils";
import { AdminBookingActions } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const FILTERS = ["all", "pending_payment", "confirmed", "active", "completed", "cancelled"] as const;

export default async function AdminBookingsPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const filter = (typeof sp.status === "string" && (FILTERS as readonly string[]).includes(sp.status) ? sp.status : "all") as (typeof FILTERS)[number];

  const conditions = [];
  if (filter !== "all") conditions.push(eq(bookings.status, filter as "confirmed"));

  const rows = await db
    .select({ booking: bookings, vehicle: vehicles, customer: users })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(bookings.createdAt))
    .limit(100);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Reservations ledger</p>
          <h2 className="mt-1 font-display text-2xl text-alabaster">Bookings</h2>
        </div>
        <p className="text-[0.7rem] uppercase tracking-[0.2em] text-alabaster/40">{rows.length} shown</p>
      </div>

      {/* Status filter */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "all" ? "/admin/bookings" : `/admin/bookings?status=${f}`}
            aria-current={filter === f ? "page" : undefined}
            className={cn(
              "rounded-md border px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.18em] transition-colors",
              filter === f ? "border-champagne bg-champagne text-obsidian" : "border-steel text-alabaster/60 hover:text-alabaster"
            )}
          >
            {f === "all" ? "All" : statusLabel[f]}
          </Link>
        ))}
      </div>

      <div className="card-line mt-4 overflow-x-auto">
        <table className="table-base min-w-[860px]">
          <thead>
            <tr><th>Reference</th><th>Driver</th><th>Vehicle</th><th>Window</th><th>Status</th><th className="text-right">Total</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {rows.map(({ booking, vehicle, customer }) => (
              <tr key={booking.id}>
                <td className="font-mono text-[0.72rem]">{booking.reference}</td>
                <td>
                  {customer.firstName} {customer.lastName}
                  <span className="block text-[0.68rem] text-alabaster/45">{customer.email}</span>
                </td>
                <td>{vehicle.make} {vehicle.model}</td>
                <td className="whitespace-nowrap">
                  {fmtDateTime(booking.pickupAt)}<span className="block text-[0.68rem] text-alabaster/45">→ {fmtDateTime(booking.returnAt)}</span>
                </td>
                <td><span className={cn("rounded-sm border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em]", statusStyles[booking.status])}>{statusLabel[booking.status]}</span></td>
                <td className="text-right font-medium">{gbp(booking.total, { decimals: 2 })}</td>
                <td><AdminBookingActions bookingId={booking.id} status={booking.status} /></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={7} className="py-10 text-center text-sm text-alabaster/50">No bookings in this state.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
