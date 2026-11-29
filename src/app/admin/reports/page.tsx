import type { Metadata } from "next";
import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, payments, vehicles } from "@/db/schema";
import { gbp } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reports", robots: { index: false } };

const DAY = 86_400_000;

function Bars({ data, format }: { data: { label: string; value: number; display?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-40 items-end gap-2.5" role="img" aria-label="Monthly trend chart">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-2">
          <span className="text-[0.6rem] font-semibold text-titanium">{format ? format(d.value) : d.value}</span>
          <div className="w-full rounded-t-sm bg-champagne/85 transition-all duration-500" style={{ height: `${Math.max(5, (d.value / max) * 100)}px` }} title={`${d.label}: ${format ? format(d.value) : d.value}`} />
          <span className="text-[0.55rem] uppercase tracking-[0.12em] text-titanium">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default async function AdminReportsPage() {
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * DAY);

  // ── Monthly bookings created (12 months) ──────────────────────
  const trendRows = await db.execute<{ month: string; bookings: string }>(sql`
    SELECT to_char(date_trunc('month', created_at), 'Mon') AS month,
           count(*)::text AS bookings
    FROM bookings
    WHERE created_at >= date_trunc('month', now()) - interval '11 months'
    GROUP BY date_trunc('month', created_at)
    ORDER BY date_trunc('month', created_at)
  `);
  const trends = (trendRows.rows as unknown as { month: string; bookings: string }[]).map((r) => ({
    label: r.month,
    value: Number(r.bookings),
  }));

  // ── Monthly summaries: bookings + captured revenue ────────────
  const bookingMonths = await db.execute<{ m: string; bookings: string; gmv: string; avg: string }>(sql`
    SELECT to_char(date_trunc('month', created_at), 'Mon YYYY') AS m,
           count(*)::text AS bookings,
           coalesce(sum(total) FILTER (WHERE status <> 'cancelled'), 0)::text AS gmv,
           coalesce(avg(total) FILTER (WHERE status <> 'cancelled'), 0)::text AS avg
    FROM bookings
    WHERE created_at >= date_trunc('month', now()) - interval '11 months'
    GROUP BY date_trunc('month', created_at)
    ORDER BY date_trunc('month', created_at)
  `);
  const revMonths = await db.execute<{ m: string; revenue: string }>(sql`
    SELECT to_char(date_trunc('month', created_at), 'Mon YYYY') AS m,
           coalesce(sum(amount) FILTER (WHERE status = 'succeeded'), 0)::text AS revenue
    FROM payments
    WHERE created_at >= date_trunc('month', now()) - interval '11 months'
    GROUP BY date_trunc('month', created_at)
  `);
  const revMap = new Map((revMonths.rows as unknown as { m: string; revenue: string }[]).map((r) => [r.m, Number(r.revenue)]));
  const summaries = (bookingMonths.rows as unknown as { m: string; bookings: string; gmv: string; avg: string }[])
    .map((r) => ({
      month: r.m,
      bookings: Number(r.bookings),
      gmv: Number(r.gmv),
      revenue: revMap.get(r.m) ?? 0,
      avg: Number(r.avg),
    }))
    .reverse();

  // ── Vehicle utilization (last 90 days, overlap-clamped) ───────
  const periodBookings = await db
    .select({ vehicleId: bookings.vehicleId, pickupAt: bookings.pickupAt, returnAt: bookings.returnAt, status: bookings.status })
    .from(bookings)
    .where(
      and(
        inArray(bookings.status, ["confirmed", "active", "completed"]),
        lt(bookings.pickupAt, now),
        gte(bookings.returnAt, ninetyDaysAgo)
      )
    );
  const fleet = await db.select({ id: vehicles.id, make: vehicles.make, model: vehicles.model, available: vehicles.available }).from(vehicles);
  const daysMap = new Map<string, { days: number; hires: number }>();
  for (const b of periodBookings) {
    const start = Math.max(b.pickupAt.getTime(), ninetyDaysAgo.getTime());
    const end = Math.min(b.returnAt.getTime(), now.getTime());
    const days = Math.max(0, Math.round((end - start) / DAY));
    const cur = daysMap.get(b.vehicleId) ?? { days: 0, hires: 0 };
    daysMap.set(b.vehicleId, { days: cur.days + days, hires: cur.hires + 1 });
  }
  const utilization = fleet
    .map((v) => {
      const u = daysMap.get(v.id) ?? { days: 0, hires: 0 };
      return { ...v, ...u, pct: Math.min(100, Math.round((u.days / 90) * 100)) };
    })
    .sort((a, b) => b.pct - a.pct);

  // ── Popular vehicles by captured revenue (all time) ───────────
  const popular = await db.execute<{ make: string; model: string; revenue: string; hires: string }>(sql`
    SELECT v.make, v.model,
           coalesce(sum(p.amount) FILTER (WHERE p.status = 'succeeded'), 0)::text AS revenue,
           count(DISTINCT b.id)::text AS hires
    FROM vehicles v
    LEFT JOIN bookings b ON b.vehicle_id = v.id AND b.status <> 'cancelled'
    LEFT JOIN payments p ON p.booking_id = b.id
    GROUP BY v.id
    ORDER BY revenue DESC, hires DESC
    LIMIT 6
  `);
  const popularRows = (popular.rows as unknown as { make: string; model: string; revenue: string; hires: string }[]).map((r) => ({
    ...r,
    revenue: Number(r.revenue),
    hires: Number(r.hires),
  }));
  const maxRevenue = Math.max(...popularRows.map((p) => p.revenue), 1);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Analytics</p>
        <h1 className="mt-1 font-display text-2xl text-alabaster">Reports &amp; performance</h1>
        <p className="mt-1 text-sm text-titanium">Every figure below is computed from live booking and payment records.</p>
      </div>

      {/* Booking trends */}
      <section aria-labelledby="trends" className="card-line p-6">
        <h2 id="trends" className="font-display text-lg text-alabaster">Booking trends — 12 months</h2>
        <div className="mt-5">{trends.length ? <Bars data={trends} /> : <p className="text-sm text-titanium">No bookings recorded yet.</p>}</div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Vehicle utilization */}
        <section aria-labelledby="util" className="card-line p-6">
          <h2 id="util" className="font-display text-lg text-alabaster">Vehicle utilisation — 90 days</h2>
          <p className="mt-1 text-[0.7rem] uppercase tracking-[0.18em] text-titanium">Share of days on hire</p>
          <ul className="mt-4 space-y-3">
            {utilization.map((v) => (
              <li key={v.id}>
                <div className="flex items-center justify-between text-[0.8rem]">
                  <span className="text-alabaster">{v.make} {v.model}</span>
                  <span className="text-titanium">{v.hires} hires · <span className="font-medium text-alabaster">{v.pct}%</span></span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-steel">
                  <span className="block h-full rounded-full bg-champagne" style={{ width: `${Math.max(v.pct, 1)}%` }} />
                </div>
              </li>
            ))}
            {utilization.length === 0 && <li className="text-sm text-titanium">No fleet data.</li>}
          </ul>
        </section>

        {/* Popular vehicles */}
        <section aria-labelledby="popular" className="card-line p-6">
          <h2 id="popular" className="font-display text-lg text-alabaster">Most requested vehicles</h2>
          <p className="mt-1 text-[0.7rem] uppercase tracking-[0.18em] text-titanium">By captured revenue, all time</p>
          <ol className="mt-4 space-y-3">
            {popularRows.map((p, i) => (
              <li key={`${p.make}${p.model}`}>
                <div className="flex items-center justify-between text-[0.8rem]">
                  <span className="flex items-center gap-2 text-alabaster">
                    <span className="font-mono text-[0.65rem] text-champagne">{String(i + 1).padStart(2, "0")}</span>
                    {p.make} {p.model}
                  </span>
                  <span className="text-titanium">{p.hires} hires · <span className="font-medium text-champagne">{gbp(p.revenue, { decimals: 0 })}</span></span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-steel">
                  <span className="block h-full rounded-full bg-champagne/70" style={{ width: `${Math.max((p.revenue / maxRevenue) * 100, 1)}%` }} />
                </div>
              </li>
            ))}
            {popularRows.length === 0 && <li className="text-sm text-titanium">No revenue recorded yet.</li>}
          </ol>
        </section>
      </div>

      {/* Monthly summary table */}
      <section aria-labelledby="monthly" className="card-line overflow-hidden">
        <div className="border-b border-steel p-5">
          <h2 id="monthly" className="font-display text-lg text-alabaster">Monthly summary</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base min-w-[680px]">
            <thead>
              <tr><th>Month</th><th className="text-right">Bookings</th><th className="text-right">Booked value</th><th className="text-right">Captured revenue</th><th className="text-right">Avg. booking</th></tr>
            </thead>
            <tbody>
              {summaries.map((s) => (
                <tr key={s.month}>
                  <td className="font-medium">{s.month}</td>
                  <td className="text-right">{s.bookings}</td>
                  <td className="text-right">{gbp(s.gmv, { decimals: 2 })}</td>
                  <td className="text-right font-medium text-champagne">{gbp(s.revenue, { decimals: 2 })}</td>
                  <td className="text-right text-titanium">{gbp(s.avg, { decimals: 2 })}</td>
                </tr>
              ))}
              {summaries.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-sm text-titanium">No data for the last 12 months.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
