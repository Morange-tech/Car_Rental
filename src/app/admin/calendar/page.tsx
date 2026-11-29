import Link from "next/link";
import type { Metadata } from "next";
import { and, asc, eq, gte, lt } from "drizzle-orm";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/db";
import { bookings, vehicles } from "@/db/schema";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reservation calendar", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

const STATUS_COLOR: Record<string, string> = {
  pending_payment: "bg-amber-400/85 text-obsidian",
  confirmed: "bg-emerald-400/85 text-obsidian",
  active: "bg-sky-400/85 text-obsidian",
  completed: "bg-steel text-alabaster",
  cancelled: "bg-red-400/50 text-alabaster line-through",
};

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default async function AdminCalendarPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const now = new Date();
  const requested = typeof sp.month === "string" ? sp.month : `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const [y, m] = requested.split("-").map(Number);
  const base = new Date(Number.isFinite(y) ? y : now.getFullYear(), (Number.isFinite(m) ? m : now.getMonth() + 1) - 1, 1);
  const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const firstWeekday = (base.getDay() + 6) % 7; // Monday-first
  const monthEnd = new Date(base.getFullYear(), base.getMonth() + 1, 1);

  const [fleet, rows] = await Promise.all([
    db.select().from(vehicles).orderBy(asc(vehicles.make)),
    db
      .select({ booking: bookings })
      .from(bookings)
      .where(and(lt(bookings.pickupAt, monthEnd), gte(bookings.returnAt, base)))
      .orderBy(asc(bookings.pickupAt))
      .limit(400),
  ]);

  // Occupancy map: vehicleId → dayIndex → { status, reference, id }
  const occupancy = new Map<string, Map<number, { status: string; reference: string; id: string }>>();
  for (const { booking } of rows) {
    if (booking.status === "cancelled") continue; // cancelled dates are released
    const start = Math.max(
      new Date(booking.pickupAt.getFullYear(), booking.pickupAt.getMonth(), booking.pickupAt.getDate()).getTime(),
      base.getTime()
    );
    const end = Math.min(
      new Date(booking.returnAt.getFullYear(), booking.returnAt.getMonth(), booking.returnAt.getDate()).getTime() + 86_400_000,
      monthEnd.getTime()
    );
    for (let t = start; t < end; t += 86_400_000) {
      const d = new Date(t);
      if (d.getMonth() !== base.getMonth() || d.getFullYear() !== base.getFullYear()) continue;
      const idx = d.getDate() - 1;
      const map = occupancy.get(booking.vehicleId) ?? new Map();
      map.set(idx, { status: booking.status, reference: booking.reference, id: booking.id });
      occupancy.set(booking.vehicleId, map);
    }
  }

  const prev = new Date(base.getFullYear(), base.getMonth() - 1, 1);
  const next = new Date(base.getFullYear(), base.getMonth() + 1, 1);
  const monthParam = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const todayIdx = now.getMonth() === base.getMonth() && now.getFullYear() === base.getFullYear() ? now.getDate() - 1 : -1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Fleet schedule</p>
          <h1 className="mt-1 font-display text-2xl text-alabaster">Reservation calendar</h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/admin/calendar?month=${monthParam(prev)}`} aria-label="Previous month" className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-titanium transition-colors hover:border-champagne hover:text-champagne">
            <ChevronLeft size={16} />
          </Link>
          <p className="min-w-40 text-center font-display text-lg text-alabaster">
            {base.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          </p>
          <Link href={`/admin/calendar?month=${monthParam(next)}`} aria-label="Next month" className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-titanium transition-colors hover:border-champagne hover:text-champagne">
            <ChevronRight size={16} />
          </Link>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.65rem] uppercase tracking-[0.16em] text-titanium">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-amber-400/85" aria-hidden="true" /> Awaiting payment</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-emerald-400/85" aria-hidden="true" /> Confirmed</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-sky-400/85" aria-hidden="true" /> On the road</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-steel" aria-hidden="true" /> Completed</span>
      </div>

      {/* Grid */}
      <div className="card-line overflow-x-auto p-4">
        <div className="min-w-[900px]">
          {/* Day header */}
          <div className="grid border-b border-steel pb-2" style={{ gridTemplateColumns: `14rem repeat(${daysInMonth}, minmax(0, 1fr))` }}>
            <span className="text-[0.6rem] font-bold uppercase tracking-[0.18em] text-titanium">Vehicle</span>
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = new Date(base.getFullYear(), base.getMonth(), i + 1);
              const weekend = d.getDay() === 0 || d.getDay() === 6;
              return (
                <span key={i} className={cn("text-center text-[0.6rem] font-semibold", weekend ? "text-titanium/70" : "text-titanium")}>
                  <span className="block">{d.getDate()}</span>
                  <span className="block text-[0.5rem] uppercase">{d.toLocaleDateString("en-GB", { weekday: "narrow" })}</span>
                </span>
              );
            })}
          </div>

          {/* Vehicle rows */}
          <div className="divide-y divide-steel/60">
            {fleet.map((v) => {
              const days = occupancy.get(v.id);
              return (
                <div key={v.id} className="grid items-center py-1.5" style={{ gridTemplateColumns: `14rem repeat(${daysInMonth}, minmax(0, 1fr))` }}>
                  <Link href={`/admin/vehicles/${v.id}/edit`} className="truncate pr-3 text-[0.75rem] text-alabaster hover:text-champagne">
                    {v.make} {v.model}
                    {!v.available && <span className="ml-1.5 text-[0.6rem] uppercase text-red-300">withheld</span>}
                  </Link>
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const cell = days?.get(i);
                    const isToday = i === todayIdx;
                    return (
                      <div
                        key={i}
                        title={cell ? `${cell.reference} · ${cell.status.replace("_", " ")}` : "Available"}
                        className={cn(
                          "mx-px h-6 rounded-[3px] transition-colors",
                          cell ? STATUS_COLOR[cell.status] ?? "bg-steel" : isToday ? "bg-champagne/25" : "bg-steel/35 hover:bg-steel/70"
                        )}
                      >
                        {cell && <span className="sr-only">{cell.reference}</span>}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {fleet.length === 0 && <p className="py-8 text-center text-sm text-titanium">No vehicles in the fleet.</p>}
          </div>
        </div>
      </div>

      <p className="text-[0.7rem] text-titanium">
        Cells link to the vehicle; hover for the booking reference. Cancelled bookings release their dates automatically —
        overlaps are additionally blocked at database level by the <span className="font-mono text-champagne">bookings_no_overlap</span> exclusion constraint.
      </p>
    </div>
  );
}
