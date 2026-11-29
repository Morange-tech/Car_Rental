import type { Metadata } from "next";
import Image from "next/image";
import { desc, eq } from "drizzle-orm";
import { MessageSquareQuote } from "lucide-react";
import { db } from "@/db";
import { reviews, users, vehicles } from "@/db/schema";
import { fmtDate, Stars, cn } from "@/lib/utils";
import { AdminReviewActions } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const rows = await db
    .select({ review: reviews, vehicle: vehicles, author: users })
    .from(reviews)
    .innerJoin(vehicles, eq(reviews.vehicleId, vehicles.id))
    .innerJoin(users, eq(reviews.userId, users.id))
    .orderBy(desc(reviews.createdAt))
    .limit(60);

  const pending = rows.filter((r) => !r.review.approved);
  const published = rows.filter((r) => r.review.approved);

  const Card = ({ row, dim }: { row: (typeof rows)[number]; dim?: boolean }) => (
    <li className={cn("card-line flex flex-col gap-3 p-5", dim && "opacity-75")}>
      <div className="flex items-start gap-3">
        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-md">
          <Image src={row.vehicle.imageUrl} alt={`${row.vehicle.make} ${row.vehicle.model}`} fill sizes="100px" className="object-cover" />
        </div>
        <div className="min-w-0">
          <p className="text-[0.72rem] font-semibold uppercase tracking-wide text-alabaster/55">{row.vehicle.make} {row.vehicle.model}</p>
          <Stars rating={row.review.rating} size={12} />
          <p className="mt-0.5 text-[0.68rem] text-alabaster/45">{row.author.firstName} {row.author.lastName} · {fmtDate(row.review.createdAt)}</p>
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold text-alabaster">{row.review.title}</p>
        <p className="mt-1 text-[0.82rem] leading-6 text-alabaster/65">{row.review.body}</p>
      </div>
      <AdminReviewActions reviewId={row.review.id} approved={row.review.approved} />
    </li>
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Editorial moderation</p>
        <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-alabaster"><MessageSquareQuote size={20} className="text-champagne" aria-hidden="true" /> Reviews</h2>
      </div>

      <section aria-labelledby="pending-heading">
        <h3 id="pending-heading" className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-amber-400">Awaiting approval · {pending.length}</h3>
        {pending.length > 0 ? (
          <ul className="mt-3 grid gap-4 lg:grid-cols-2">{pending.map((row) => <Card key={row.review.id} row={row} />)}</ul>
        ) : (
          <p className="mt-2 text-sm text-alabaster/45">Nothing pending — the queue is clear.</p>
        )}
      </section>

      <section aria-labelledby="published-heading">
        <h3 id="published-heading" className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-emerald-400">Published · {published.length}</h3>
        <ul className="mt-3 grid gap-4 lg:grid-cols-2">{published.map((row) => <Card key={row.review.id} row={row} dim />)}</ul>
      </section>
    </div>
  );
}
