import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq, inArray, sum, count, sql } from "drizzle-orm";
import { ArrowLeft, Eye, Mail, Phone, ShieldCheck, CalendarCheck } from "lucide-react";
import { db } from "@/db";
import { bookings, payments, users, vehicles } from "@/db/schema";
import { gbp, fmtDate, fmtDateTime, statusLabel, statusStyles, cn, maskEmail } from "@/lib/utils";
import { getSessionUser, audit } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Customer record", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminCustomerDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Search;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const [customer] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!customer) notFound();

  // Sensitive-data reveal: explicit, server-side, audit-logged.
  const reveal = sp.reveal === "1";
  const actor = await getSessionUser();
  if (reveal && actor && actor.id !== customer.id) {
    await audit(actor.id, "customer.pii_revealed", "user", customer.id, { role: customer.role });
  }

  const bookingRows = await db
    .select({ booking: bookings, vehicle: vehicles })
    .from(bookings)
    .innerJoin(vehicles, eq(bookings.vehicleId, vehicles.id))
    .where(eq(bookings.userId, customer.id))
    .orderBy(desc(bookings.createdAt))
    .limit(50);

  const [stats] = await db
    .select({
      total: count(),
      paid: sql<number>`coalesce(sum(${payments.amount}) filter (where ${payments.status} = 'succeeded'), 0)::numeric`,
    })
    .from(bookings)
    .leftJoin(payments, eq(payments.bookingId, bookings.id))
    .where(eq(bookings.userId, customer.id));

  const lifetimePence = Math.round(Number(stats?.paid ?? 0) * 100);
  const tier = lifetimePence >= 2_000_000 ? "Collector" : lifetimePence >= 500_000 ? "Connoisseur" : "Member";

  return (
    <div className="space-y-5">
      <Link href="/admin/customers" className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-titanium hover:text-champagne">
        <ArrowLeft size={14} aria-hidden="true" /> All customers
      </Link>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Identity */}
        <div className="card-line p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-steel font-display text-alabaster">
              {customer.firstName[0]}{customer.lastName[0]}
            </span>
            <div>
              <p className="font-display text-xl text-alabaster">{customer.firstName} {customer.lastName}</p>
              <p className="text-[0.65rem] uppercase tracking-[0.18em] text-titanium">{tier} · {customer.role}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-steel pt-4 text-[0.82rem]">
            <div className="flex items-start justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-titanium"><Mail size={13} aria-hidden="true" /> Email</dt>
              <dd className="text-right">
                {reveal ? customer.email : maskEmail(customer.email)}
                {!reveal && (
                  <Link href={`/admin/customers/${customer.id}?reveal=1`} className="ml-2 inline-flex items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-champagne hover:underline">
                    <Eye size={11} aria-hidden="true" /> Reveal
                  </Link>
                )}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-titanium"><Phone size={13} aria-hidden="true" /> Mobile</dt>
              <dd className="text-right">{customer.phone ?? "—"}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-titanium">Licence</dt>
              <dd className="text-right font-mono text-[0.72rem]">{customer.licenseNumber ?? "not on file"}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-titanium">Email verified</dt>
              <dd className={cn("text-right", customer.emailVerifiedAt ? "text-pine" : "text-amber-300")}>
                {customer.emailVerifiedAt ? fmtDate(customer.emailVerifiedAt) : "pending"}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-titanium">Member since</dt>
              <dd className="text-right">{fmtDate(customer.createdAt)}</dd>
            </div>
          </dl>

          {reveal && (
            <p className="mt-4 flex items-start gap-2 rounded-md border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[0.68rem] leading-4 text-amber-200">
              <ShieldCheck size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
              Full contact details shown. This access has been written to the audit log against your account.
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-3 gap-3">
            <div className="card-line p-4">
              <p className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">Bookings</p>
              <p className="mt-1 font-display text-2xl text-alabaster">{stats?.total ?? 0}</p>
            </div>
            <div className="card-line p-4">
              <p className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">Lifetime spend</p>
              <p className="mt-1 font-display text-2xl text-champagne">{gbp(lifetimePence / 100, { decimals: 0 })}</p>
            </div>
            <div className="card-line p-4">
              <p className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">Account status</p>
              <p className="mt-1 font-display text-2xl text-pine">Active</p>
            </div>
          </div>

          {/* Booking history */}
          <div className="card-line overflow-hidden">
            <div className="flex items-center gap-2 border-b border-steel p-4">
              <CalendarCheck size={15} className="text-champagne" aria-hidden="true" />
              <h2 className="font-display text-lg text-alabaster">Booking history</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="table-base min-w-[620px]">
                <thead>
                  <tr><th>Reference</th><th>Vehicle</th><th>Window</th><th>Status</th><th className="text-right">Total</th></tr>
                </thead>
                <tbody>
                  {bookingRows.map(({ booking, vehicle }) => (
                    <tr key={booking.id}>
                      <td><Link href={`/admin/bookings/${booking.id}`} className="font-mono text-[0.7rem] text-champagne hover:underline">{booking.reference}</Link></td>
                      <td>{vehicle.make} {vehicle.model}</td>
                      <td className="whitespace-nowrap text-titanium">{fmtDate(booking.pickupAt)} → {fmtDate(booking.returnAt)}</td>
                      <td><span className={cn("rounded-sm border px-2 py-0.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em]", statusStyles[booking.status])}>{statusLabel[booking.status]}</span></td>
                      <td className="text-right font-medium">{gbp(booking.total, { decimals: 2 })}</td>
                    </tr>
                  ))}
                  {bookingRows.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-sm text-titanium">No bookings yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
