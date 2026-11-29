import Link from "next/link";
import type { Metadata } from "next";
import { and, count, desc, eq, gte, inArray, sql, sum } from "drizzle-orm";
import { ArrowRight, Banknote, CalendarClock, CarFront, TrendingUp, CircleCheck, Clock3, Gauge } from "lucide-react";
import { db } from "@/db";
import { bookings, contactMessages, payments, reviews, users, vehicles } from "@/db/schema";
import { gbp, fmtDateTime, statusLabel, statusStyles, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

function MonthlyRevenueChart({ data }: { data: { month: string; total: number }[] }) {
  const max = Math.max(...data.map((d) => d.total), 1);
  return (
    <div className="flex h-44 items-end gap-3 sm:gap-4" role="img" aria-label="Revenue over the last 6 months">
      {data.map((d) => (
        <div key={d.month} className="flex flex-1 flex-col items-center gap-2">
          <p className="text-[0.62rem] font-semibold text-titanium">{d.total > 0 ? gbp(d.total, { decimals: 0 }) : "—"}</p>
          <div
            className="w-full rounded-t-sm bg-gradient-to-t from-champagne/70 to-champagne transition-all duration-500"
            style={{ height: `${Math.max(6, (d.total / max) * 120)}px` }}
            title={`${d.month}: ${gbp(d.total, { decimals: 2 })}`}
          />
          <p className="text-[0.6rem] uppercase tracking-[0.18em] text-titanium">{d.month}</p>
        </div>
      ))}
    </div>
  );
}

function Kpi({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Banknote;
  tone?: "default" | "gold" | "green";
}) {
  return (
    <div className="card-line p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-[0.58rem] font-semibold uppercase tracking-[0.18em] text-titanium">{label}</p>
        <Icon size={16} strokeWidth={1.5} className={tone === "gold" ? "text-champagne" : tone === "green" ? "text-pine" : "text-titanium"} aria-hidden="true" />
      </div>
      <p className={cn("mt-2 font-display text-[1.65rem] leading-none sm:text-[1.9rem]", tone === "gold" ? "text-champagne" : "text-alabaster")}>{value}</p>
      {sub && <p className="mt-1.5 text-[0.66rem] text-titanium">{sub}</p>}
    </div>
  );
}

export default async function AdminOverview() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 86_400_000);

  // ── Fleet KPIs ────────────────────────────────────────────────
  const [fleetStats] = await db
    .select({ total: count(), available: sql<number>`count(*) filter (where ${vehicles.available})::int` })
    .from(vehicles);

  // ── Booking KPIs ──────────────────────────────────────────────
  const statusRows = await db
    .select({ status: bookings.status, n: count() })
    .from(bookings)
    .groupBy(bookings.status);
  const byStatus = Object.fromEntries(statusRows.map((r) => [r.status, r.n])) as Record<string, number>;
  const totalBookings = statusRows.reduce((a, r) => a + r.n, 0);
  const activeRes = byStatus["active"] ?? 0;
  const pendingRes = byStatus["pending_payment"] ?? 0;
  const completedRes = byStatus["completed"] ?? 0;
  const confirmedRes = byStatus["confirmed"] ?? 0;
  const cancelledRes = byStatus["cancelled"] ?? 0;
  // Conversion = bookings that reached a paid state ÷ bookings created
  const paidBookings = activeRes + completedRes + confirmedRes;
  const conversion = totalBookings > 0 ? Math.round((paidBookings / totalBookings) * 100) : 0;
  const cancelRate = totalBookings > 0 ? Math.round((cancelledRes / totalBookings) * 100) : 0;

  // ── Revenue KPIs ──────────────────────────────────────────────
  const [totalRev] = await db
    .select({ total: sum(payments.amount) })
    .from(payments)
    .where(eq(payments.status, "succeeded"));
  const [monthRev] = await db
    .select({ total: sum(payments.amount) })
    .from(payments)
    .where(and(eq(payments.status, "succeeded"), gte(payments.createdAt, monthStart)));
  const [pendingValue] = await db
    .select({ total: sum(bookings.total) })
    .from(bookings)
    .where(eq(bookings.status, "pending_payment"));

  // ── Activity ──────────────────────────────────────────────────
  const [{ pendingReviews }] = await db.select({ pendingReviews: count() }).from(reviews).where(eq(reviews.approved, false));
  const [{ messages }] = await db.select({ messages: count() }).from(contactMessages);
  const [{ upcoming }] = await db
    .select({ upcoming: count() })
    .from(bookings)
    .where(and(inArray(bookings.status, ["confirmed", "active"]), gte(bookings.pickupAt, ninetyDaysAgo)));

  // ── 6-month revenue series ────────────────────────────────────
  const monthly = await db.execute<{ month: string; total: string }>(sql`
    SELECT to_char(date_trunc('month', created_at), 'Mon') AS month,
           coalesce(sum(amount) FILTER (WHERE status = 'succeeded'), 0)::numeric AS total
    FROM payments
    WHERE created_at >= date_trunc('month', now()) - interval '5 months'
    GROUP BY date_trunc('month', created_at)
    ORDER BY date_trunc('month', created_at)
  `);
  const monthlyData = (monthly.rows as unknown as { month: string; total: string }[]).map((r) => ({
    month: r.month,
    total: Number(r.total),
  }));

  const recent = await db
    .select({ booking: bookings, vehicle: vehicles, customer: users })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .orderBy(desc(bookings.createdAt))
    .limit(6);

  const statusDist = [
    { key: "pending_payment", n: pendingRes, color: "bg-amber-400" },
    { key: "confirmed", n: confirmedRes, color: "bg-emerald-400" },
    { key: "active", n: activeRes, color: "bg-sky-400" },
    { key: "completed", n: completedRes, color: "bg-steel" },
    { key: "cancelled", n: cancelledRes, color: "bg-red-400" },
  ].filter((s) => s.n > 0);

  return (
    <div className="space-y-6">
      {/* ── KPI grid ─────────────────────────────────────────── */}
      <section aria-label="Key performance indicators">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi label="Total vehicles" value={String(fleetStats?.total ?? 0)} sub={`${fleetStats?.available ?? 0} available now`} icon={CarFront} />
          <Kpi label="Active reservations" value={String(activeRes)} sub={`${upcoming} pick-ups in 90 days`} icon={Gauge} tone="green" />
          <Kpi label="Pending reservations" value={String(pendingRes)} sub={`${gbp(pendingValue?.total ?? 0, { decimals: 0 })} awaiting payment`} icon={Clock3} />
          <Kpi label="Completed rentals" value={String(completedRes)} sub={`${totalBookings} bookings lifetime`} icon={CircleCheck} />
          <Kpi label="Total revenue" value={gbp(totalRev?.total ?? 0, { decimals: 0 })} sub="Captured payments, all time" icon={Banknote} tone="gold" />
          <Kpi label="Monthly revenue" value={gbp(monthRev?.total ?? 0, { decimals: 0 })} sub={now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })} icon={TrendingUp} tone="gold" />
          <Kpi label="Booking conversion" value={`${conversion}%`} sub="Reached paid state ÷ created" icon={Gauge} />
          <Kpi label="Cancellation rate" value={`${cancelRate}%`} sub={`${cancelledRes} cancelled bookings`} icon={CalendarClock} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* ── Revenue chart ──────────────────────────────────── */}
        <div className="card-line p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg text-alabaster">Revenue — last 6 months</h2>
            <Link href="/admin/reports" className="flex items-center gap-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-titanium hover:text-champagne">
              Full reports <ArrowRight size={12} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5">
            {monthlyData.length > 0 ? <MonthlyRevenueChart data={mobileSafe(monthlyData)} /> : <p className="text-sm text-titanium">Payment history will appear here.</p>}
          </div>
        </div>

        {/* ── Status distribution + queues ───────────────────── */}
        <div className="space-y-4 lg:col-span-2">
          <div className="card-line p-5">
            <h2 className="font-display text-lg text-alabaster">Booking pipeline</h2>
            {totalBookings > 0 ? (
              <>
                <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-steel" role="img" aria-label="Booking status distribution">
                  {statusDist.map((s) => (
                    <span key={s.key} className={cn("h-full", s.color)} style={{ width: `${(s.n / totalBookings) * 100}%` }} title={`${statusLabel[s.key]}: ${s.n}`} />
                  ))}
                </div>
                <ul className="mt-3 space-y-1.5">
                  {statusDist.map((s) => (
                    <li key={s.key} className="flex items-center justify-between text-[0.75rem]">
                      <span className="flex items-center gap-2 text-titanium"><span className={cn("h-2 w-2 rounded-full", s.color)} aria-hidden="true" />{statusLabel[s.key]}</span>
                      <span className="font-medium text-alabaster">{s.n} · {Math.round((s.n / totalBookings) * 100)}%</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-2 text-sm text-titanium">No bookings yet.</p>
            )}
          </div>

          <Link href="/admin/reviews" className="card-line flex items-center justify-between gap-3 p-5 transition-colors hover:border-champagne/50">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-champagne/10 text-champagne text-sm font-bold">{pendingReviews}</span>
              <div>
                <p className="text-sm font-semibold text-alabaster">Reviews awaiting moderation</p>
                <p className="text-[0.7rem] text-titanium">Approve to publish on vehicle pages</p>
              </div>
            </div>
            <ArrowRight size={16} className="shrink-0 text-titanium" aria-hidden="true" />
          </Link>
          <Link href="/admin/messages" className="card-line flex items-center justify-between gap-3 p-5 transition-colors hover:border-champagne/50">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-champagne/10 text-champagne text-sm font-bold">{messages}</span>
              <div>
                <p className="text-sm font-semibold text-alabaster">Concierge messages</p>
                <p className="text-[0.7rem] text-titanium">Private enquiries awaiting a reply</p>
              </div>
            </div>
            <ArrowRight size={16} className="shrink-0 text-titanium" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* ── Recent bookings ──────────────────────────────────── */}
      <div className="card-line overflow-hidden">
        <div className="flex items-center justify-between border-b border-steel p-5">
          <h2 className="font-display text-lg text-alabaster">Latest reservations</h2>
          <Link href="/admin/bookings" className="flex items-center gap-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-titanium hover:text-champagne">
            Open bookings <ArrowRight size={12} aria-hidden="true" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base min-w-[720px]">
            <thead>
              <tr><th>Reference</th><th>Driver</th><th>Vehicle</th><th>Window</th><th>Status</th><th className="text-right">Total</th></tr>
            </thead>
            <tbody>
              {recent.map(({ booking, vehicle, customer }) => (
                <tr key={booking.id}>
                  <td><Link href={`/admin/bookings/${booking.id}`} className="font-mono text-[0.72rem] text-champagne hover:underline">{booking.reference}</Link></td>
                  <td>{customer.firstName} {customer.lastName}</td>
                  <td>{vehicle.make} {vehicle.model}</td>
                  <td className="whitespace-nowrap">{fmtDateTime(booking.pickupAt)}</td>
                  <td><span className={cn("rounded-sm border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em]", statusStyles[booking.status])}>{statusLabel[booking.status]}</span></td>
                  <td className="text-right font-medium">{gbp(booking.total, { decimals: 2 })}</td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-sm text-titanium">No reservations yet — the console will populate as bookings arrive.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/** Guard against an empty chart series. */
function mobileSafe(data: { month: string; total: number }[]) {
  return data.length ? data : [{ month: "—", total: 0 }];
}
