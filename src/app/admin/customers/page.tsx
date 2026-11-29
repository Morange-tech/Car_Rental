import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, ilike, or, sql, count } from "drizzle-orm";
import { Search, Users } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, users } from "@/db/schema";
import { gbp, fmtDate, maskEmail } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Customers", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminCustomersPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const where = q
    ? or(ilike(users.firstName, `%${q}%`), ilike(users.lastName, `%${q}%`), ilike(users.email, `%${q}%`))
    : undefined;

  const [{ total }] = await db.select({ total: count() }).from(users).where(eq(users.role, "customer"));
  const customers = await db
    .select()
    .from(users)
    .where(where && eq(users.role, "customer") ? where : q ? undefined : eq(users.role, "customer"))
    .orderBy(desc(users.createdAt))
    .limit(100);

  const scoped = customers.filter((c) => c.role === "customer");

  const bookingAgg = await db
    .select({
      userId: bookings.userId,
      n: sql<number>`count(distinct ${bookings.id})::int`,
      lifetime: sql<string>`coalesce(sum(${payments.amount}) filter (where ${payments.status} = 'succeeded'), 0)::numeric`,
      lastBooking: sql<Date | null>`max(${bookings.createdAt})`,
    })
    .from(bookings)
    .leftJoin(payments, eq(payments.bookingId, bookings.id))
    .groupBy(bookings.userId);
  const agg = new Map(bookingAgg.map((r) => [r.userId, r]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Members of the House</p>
          <h1 className="mt-1 font-display text-2xl text-alabaster">Customers · {q ? scoped.length : total}</h1>
        </div>
        <form method="get" action="/admin/customers" className="flex gap-2">
          <label htmlFor="cust-q" className="sr-only">Search customers</label>
          <input
            id="cust-q"
            name="q"
            defaultValue={q}
            placeholder="Name or email…"
            className="input !w-56"
          />
          <button type="submit" className="btn btn-primary !px-4 !py-2.5 text-[0.68rem] uppercase tracking-[0.18em]">
            <Search size={14} aria-hidden="true" /> Search
          </button>
        </form>
      </div>

      <div className="card-line overflow-x-auto">
        <table className="table-base min-w-[860px]">
          <thead>
            <tr><th>Member</th><th>Contact</th><th>Bookings</th><th>Last hire</th><th className="text-right">Lifetime spend</th><th>Joined</th><th></th></tr>
          </thead>
          <tbody>
            {scoped.map((c) => {
              const a = agg.get(c.id);
              return (
                <tr key={c.id}>
                  <td>
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-steel text-[0.65rem] font-semibold text-alabaster">
                        {c.firstName[0]}{c.lastName[0]}
                      </span>
                      <span className="font-medium">{c.firstName} {c.lastName}</span>
                    </span>
                  </td>
                  <td>
                    <a href={`mailto:${c.email}`} className="text-champagne hover:underline">{maskEmail(c.email)}</a>
                    <span className="block text-[0.68rem] text-titanium">{c.phone ?? "—"}</span>
                  </td>
                  <td>{a?.n ?? 0}</td>
                  <td className="text-titanium">{a?.lastBooking ? fmtDate(a.lastBooking) : "—"}</td>
                  <td className="text-right font-medium">{gbp(a?.lifetime ?? 0, { decimals: 2 })}</td>
                  <td className="text-titanium">{fmtDate(c.createdAt)}</td>
                  <td className="text-right">
                    <Link href={`/admin/customers/${c.id}`} className="rounded-md border border-steel px-2.5 py-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-titanium transition-colors hover:border-champagne hover:text-champagne">
                      Record
                    </Link>
                  </td>
                </tr>
              );
            })}
            {scoped.length === 0 && (
              <tr>
                <td colSpan={7} className="py-12 text-center">
                  <Users size={24} className="mx-auto text-titanium/50" aria-hidden="true" />
                  <p className="mt-2 text-sm text-titanium">{q ? `No customers match “${q}”.` : "No customers yet."}</p>
                  {q && <Link href="/admin/customers" className="mt-2 inline-block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-champagne hover:underline">Clear search</Link>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-[0.7rem] text-titanium">Contact details are masked by default. Full reveal happens on the customer record and is audit-logged.</p>
    </div>
  );
}
