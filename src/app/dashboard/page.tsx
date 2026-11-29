import Link from "next/link";
import Image from "next/image";
import { and, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { ArrowRight, Bell, CalendarClock, Sparkles } from "lucide-react";
import { db } from "@/db";
import { bookings, notifications, payments, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { gbp, fmtDateTime, statusLabel, statusStyles } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardOverview() {
  const user = await requireUser("/dashboard");

  const upcoming = await db
    .select({
      booking: bookings,
      vehicle: vehicles,
      isRecent: sql<boolean>`${bookings.pickupAt} > now() - interval '1 day'`.as("is_recent"),
    })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(and(eq(bookings.userId, user.id), inArray(bookings.status, ["pending_payment", "confirmed", "active"])))
    .orderBy(bookings.pickupAt);

  const [spentRow] = await db
    .select({ total: sum(payments.amount) })
    .from(payments)
    .innerJoin(bookings, eq(payments.bookingId, bookings.id))
    .where(and(eq(bookings.userId, user.id), eq(payments.status, "succeeded")));
  const spentPence = Math.round(Number(spentRow?.total ?? 0) * 100);

  const tier = spentPence >= 2_000_000 ? { name: "Collector", next: null }
    : spentPence >= 500_000 ? { name: "Connoisseur", next: "Collector — £20,000 lifetime spend" }
    : { name: "Member", next: "Connoisseur — £5,000 lifetime spend" };

  const recentNotes = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(3);

    const next = upcoming.find(({ isRecent }) => isRecent) ?? upcoming[0];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <p className="eyebrow">The Aurelia member experience</p>
        <h1 className="mt-1.5 font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">
          Good evening, {user.firstName}.
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="card-line p-5">
          <p className="label">Live hires</p>
          <p className="mt-1 font-display text-3xl text-alabaster">{upcoming.length}</p>
        </div>
        <div className="card-line p-5">
          <p className="label">Lifetime spend</p>
          <p className="mt-1 font-display text-3xl text-alabaster">{gbp(spentPence / 100, { decimals: 0 })}</p>
        </div>
        <div className="card-line col-span-2 p-5 sm:col-span-1">
          <p className="label flex items-center gap-1.5"><Sparkles size={12} className="text-champagne" aria-hidden="true" /> Member tier</p>
          <p className="mt-1 font-display text-3xl text-champagne">{tier.name}</p>
          {tier.next && <p className="mt-1 text-[0.65rem] text-alabaster/50">Next: {tier.next}</p>}
        </div>
      </div>

      {/* Next hire */}
      {next ? (
        <div className="card-line overflow-hidden">
          <div className="grid sm:grid-cols-5">
            <div className="relative min-h-40 sm:col-span-2">
              <Image src={next.vehicle.imageUrl} alt={`${next.vehicle.make} ${next.vehicle.model}`} fill sizes="(max-width: 640px) 100vw, 40vw" className="object-cover" />
            </div>
            <div className="p-6 sm:col-span-3">
              <div className="flex items-center justify-between gap-3">
                <p className="label flex items-center gap-1.5 !mb-0"><CalendarClock size={12} className="text-champagne" aria-hidden="true" /> Your next hire</p>
                <span className={`rounded-sm border px-2 py-0.5 text-[0.6rem] font-semibold uppercase tracking-[0.18em] ${statusStyles[next.booking.status]}`}>{statusLabel[next.booking.status]}</span>
              </div>
              <p className="mt-3 font-display text-2xl text-alabaster">{next.vehicle.make} {next.vehicle.model}</p>
              <p className="mt-1 text-sm text-alabaster/60">{fmtDateTime(next.booking.pickupAt)} → {fmtDateTime(next.booking.returnAt)}</p>
              <p className="font-mono text-[0.72rem] text-alabaster/45">{next.booking.reference} · {gbp(next.booking.total, { decimals: 2 })}</p>
              <Link href={`/booking/${next.booking.id}`} className="mt-4 inline-flex items-center gap-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-champagne hover:text-alabaster">
                View booking <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="card-line p-8 text-center">
          <p className="font-display text-xl text-alabaster">Nothing booked — yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-alabaster/55">Every legendary weekend begins with a single reservation.</p>
          <Link href="/fleet" className="btn btn-primary mt-5 !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">Explore the fleet</Link>
        </div>
      )}

      {/* Recent notifications */}
      <div className="card-line p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-display text-lg text-alabaster"><Bell size={17} className="text-champagne" aria-hidden="true" /> Recent</h2>
          <Link href="/dashboard/notifications" className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-alabaster/50 hover:text-champagne">All notifications</Link>
        </div>
        {recentNotes.length > 0 ? (
          <ul className="mt-4 divide-y divide-steel">
            {recentNotes.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-medium text-alabaster">{n.title}</p>
                  <p className="mt-0.5 text-[0.78rem] leading-5 text-alabaster/55">{n.body}</p>
                </div>
                {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-champagne" aria-label="Unread" />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-alabaster/50">No notifications yet — we only write when it matters.</p>
        )}
      </div>
    </div>
  );
}
