import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { ChevronRight } from "lucide-react";
import { db } from "@/db";
import { bookings, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDate, statusLabel, statusStyles, cn, EmptyState } from "@/lib/utils";

export const metadata: Metadata = { title: "My bookings", robots: { index: false } };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MyBookingsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/dashboard/bookings");
  const sp = await searchParams;
  const filter = typeof sp.filter === "string" ? sp.filter : "all";

  const rows = await db
    .select({ booking: bookings, vehicle: vehicles })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(eq(bookings.userId, user.id))
    .orderBy(desc(bookings.createdAt));

  const filtered = rows.filter(({ booking }) => {
    if (filter === "upcoming") return ["pending_payment", "confirmed", "active"].includes(booking.status);
    if (filter === "completed") return booking.status === "completed";
    if (filter === "cancelled") return booking.status === "cancelled";
    return true;
  });

  const tabs = [
    { id: "all", label: "All" },
    { id: "upcoming", label: "Upcoming" },
    { id: "completed", label: "Completed" },
    { id: "cancelled", label: "Cancelled" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Reservations</p>
          <h1 className="mt-1.5 font-display text-3xl font-medium tracking-tight text-alabaster">My bookings</h1>
        </div>
        <Link href="/fleet" className="btn btn-primary !px-5 !py-2.5 text-[0.72rem] uppercase tracking-[0.2em]">New reservation</Link>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex gap-1 border-b border-steel" role="tablist" aria-label="Filter bookings">
        {tabs.map((t) => (
          <Link
            key={t.id}
            role="tab"
            aria-selected={filter === t.id}
            href={t.id === "all" ? "/dashboard/bookings" : `/dashboard/bookings?filter=${t.id}`}
            className={cn(
              "-mb-px border-b-2 px-4 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.18em] transition-colors",
              filter === t.id ? "border-champagne text-alabaster" : "border-transparent text-alabaster/45 hover:text-alabaster"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Nothing here yet" body="When you reserve, your bookings will live here — with invoices, deposits and concierge notes." ctaHref="/fleet" ctaLabel="Explore the fleet" />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {filtered.map(({ booking, vehicle }) => (
            <li key={booking.id}>
              <Link
                href={`/dashboard/bookings/${booking.id}`}
                className="card-line group flex items-center gap-4 p-3 transition-all hover:border-champagne/60 sm:gap-6 sm:p-4"
              >
                <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg sm:h-24 sm:w-44">
                  <Image src={vehicle.imageUrl} alt={`${vehicle.make} ${vehicle.model}`} fill sizes="180px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-[0.7rem] text-alabaster/45">{booking.reference}</span>
                    <span className={cn("rounded-sm border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.18em]", statusStyles[booking.status])}>
                      {statusLabel[booking.status]}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-display text-lg text-alabaster">{vehicle.make} {vehicle.model}</p>
                  <p className="text-[0.75rem] text-alabaster/55">{fmtDate(booking.pickupAt)} → {fmtDate(booking.returnAt)} · {booking.days} {booking.days === 1 ? "day" : "days"}</p>
                </div>
                <div className="hidden text-right sm:block">
                  <p className="font-display text-lg text-alabaster">{gbp(booking.total, { decimals: 2 })}</p>
                  <p className="text-[0.62rem] uppercase tracking-[0.18em] text-alabaster/40">total</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-alabaster/30 transition-transform group-hover:translate-x-1 group-hover:text-champagne" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
