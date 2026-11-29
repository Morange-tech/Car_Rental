import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, avg, asc, count, eq, desc, ne } from "drizzle-orm";
import {
  ChevronRight, MapPin, Fuel, Users, DoorOpen, Cog, Zap, Gauge,
  CalendarClock, CircleGauge, Check, ShieldCheck, KeyRound,
} from "lucide-react";
import { db } from "@/db";
import { categories, extras, reviews, users, vehicles } from "@/db/schema";
import { gbp, fmtDate, Stars } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";
import { BookingWidget } from "@/components/booking/booking-widget";
import { AvailabilityCalendar } from "@/components/booking/availability-calendar";
import { VehicleGallery } from "@/components/fleet/vehicle-gallery";
import { VehicleCard } from "@/components/fleet/vehicle-card";
import { ReviewForm } from "@/components/reviews/review-form";
import { Reveal } from "@/components/motion/reveal";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

async function getVehicle(slug: string) {
  const [row] = await db
    .select({ v: vehicles, categoryName: categories.name, categorySlug: categories.slug })
    .from(vehicles)
    .leftJoin(categories, eq(vehicles.categoryId, categories.id))
    .where(eq(vehicles.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const row = await getVehicle(slug).catch(() => null);
  if (!row) return { title: "Vehicle not found" };
  return {
    title: `${row.v.make} ${row.v.model} — Hire from ${gbp(row.v.dailyRate, { decimals: 0 })}/day`,
    description: row.v.tagline ?? `${row.v.year} ${row.v.make} ${row.v.model} available for private hire in London with Aurelia Motors.`,
    openGraph: { images: [{ url: row.v.imageUrl }] },
  };
}

const CONDITIONS = [
  { icon: Users, title: "Eligible drivers", body: "25+ with a full licence held 2 years (30+ and 3 clean years for supercars and classics). Overseas licences accepted with passport and DVLA check code." },
  { icon: ShieldCheck, title: "Insurance & excess", body: "Comprehensive cover included; standard excess £1,500 (£2,500 supercars/classics). Zero-excess available at £35/day." },
  { icon: KeyRound, title: "Deposit", body: `Refundable pre-authorisation taken at handover, released within 2 working days of a satisfactory inspection.` },
  { icon: CalendarClock, title: "Cancellation", body: "Free to 72h before pick-up · 50% refund to 24h · non-refundable within 24h. Aurelia-initiated cancellations are always fully refunded." },
];

export default async function VehicleDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);

  const row = await getVehicle(slug);
  if (!row) notFound();
  const { v, categoryName, categorySlug } = row;

  const user = await getSessionUser();
  const [ratingRow] = await db
    .select({ avg: avg(reviews.rating), count: count() })
    .from(reviews)
    .where(and(eq(reviews.vehicleId, v.id), eq(reviews.approved, true)));
  const rating = ratingRow?.avg ? Number(ratingRow.avg) : null;
  const reviewCount = ratingRow?.count ?? 0;

  const reviewList = await db
    .select({ review: reviews, firstName: users.firstName, lastName: users.lastName })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(and(eq(reviews.vehicleId, v.id), eq(reviews.approved, true)))
    .orderBy(desc(reviews.createdAt))
    .limit(10);

  const extraRows = await db.select().from(extras).where(eq(extras.active, true)).orderBy(asc(extras.name));

  // Related vehicles — same class, rated, never the current one
  const relatedRows = await db
    .select({ v: vehicles, categoryName: categories.name })
    .from(vehicles)
    .leftJoin(categories, eq(vehicles.categoryId, categories.id))
    .where(and(eq(vehicles.categoryId, v.categoryId), ne(vehicles.id, v.id), eq(vehicles.available, true)))
    .limit(3);
  const relatedIds = relatedRows.map((r) => r.v.id);
  const relatedRatings = relatedIds.length
    ? await db
        .select({ vehicleId: reviews.vehicleId, avg: avg(reviews.rating), count: count() })
        .from(reviews)
        .where(and(eq(reviews.approved, true)))
        .groupBy(reviews.vehicleId)
    : [];
  const relatedMap = new Map(relatedRatings.filter((r) => relatedIds.includes(r.vehicleId)).map((r) => [r.vehicleId, { avg: Number(r.avg), count: r.count }]));

  const specs = [
    { icon: Zap, label: "Power", value: `${v.powerBhp} bhp` },
    { icon: Gauge, label: "0–62 mph", value: v.zeroToSixty ? `${v.zeroToSixty} s` : "—" },
    { icon: CircleGauge, label: "Top speed", value: v.topSpeed ? `${v.topSpeed} mph` : "—" },
    { icon: Users, label: "Seats", value: `${v.seats}` },
    { icon: DoorOpen, label: "Doors", value: `${v.doors}` },
    { icon: Cog, label: "Gearbox", value: v.transmission },
    { icon: Fuel, label: "Energy", value: v.fuelType },
    { icon: CalendarClock, label: "Year", value: `${v.year}` },
  ];

  const gallery = [v.imageUrl, ...(v.gallery ?? [])];

  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="border-b border-steel bg-carbon">
        <ol className="mx-auto flex max-w-7xl items-center gap-2 px-5 py-3 text-[0.7rem] uppercase tracking-[0.18em] text-alabaster/50 sm:px-6">
          <li><Link href="/fleet" className="hover:text-champagne">Fleet</Link></li>
          <ChevronRight size={12} aria-hidden="true" />
          <li><Link href={`/fleet?category=${categorySlug ?? ""}`} className="hover:text-champagne">{categoryName}</Link></li>
          <ChevronRight size={12} aria-hidden="true" />
          <li aria-current="page" className="text-alabaster">{v.make} {v.model}</li>
        </ol>
      </nav>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-6 lg:grid-cols-12 lg:py-12">
        {/* ── Main column ─────────────────────────────────────── */}
        <div className="lg:col-span-7">
          {/* Gallery */}
          <VehicleGallery images={gallery} alt={`${v.year} ${v.make} ${v.model}`} />

          {/* Name, price, rating */}
          <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[0.6rem] uppercase tracking-[0.26em] text-champagne">{categoryName}</p>
              <h1 className="mt-1 font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">
                {v.make} <span className="italic text-champagne">{v.model}</span>
              </h1>
              {v.tagline && <p className="mt-1 font-display text-lg italic text-alabaster/60">{v.tagline}</p>}
            </div>
            <div className="shrink-0 text-right">
              <p className="font-display text-3xl text-alabaster">{gbp(v.dailyRate, { decimals: 0 })}</p>
              <p className="text-[0.62rem] uppercase tracking-[0.2em] text-alabaster/45">per day · VAT incl.</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-alabaster/60">
            {rating !== null ? (
              <span className="flex items-center gap-2">
                <Stars rating={rating} />
                <span className="font-medium text-alabaster">{rating.toFixed(1)}</span> · {reviewCount} {reviewCount === 1 ? "review" : "reviews"}
              </span>
            ) : (
              <span className="italic text-alabaster/45">Awaiting its first reviews</span>
            )}
            <span className="flex items-center gap-1.5"><MapPin size={13} aria-hidden="true" /> {v.location}</span>
            <span className={`flex items-center gap-1.5 font-medium ${v.available ? "text-pine" : "text-red-400"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${v.available ? "bg-pine" : "bg-red-500"}`} aria-hidden="true" />
              {v.available ? "Available for these dates" : "Currently on hire"}
            </span>
          </div>

          {v.description && <p className="mt-4 max-w-2xl text-[0.92rem] leading-7 text-alabaster/75">{v.description}</p>}

          {/* Specifications */}
          <section aria-labelledby="specs-heading" className="mt-8">
            <h2 id="specs-heading" className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-alabaster/45">Specifications</h2>
            <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-steel bg-steel sm:grid-cols-4">
              {specs.map((s) => (
                <div key={s.label} className="bg-carbon p-3.5">
                  <s.icon size={16} strokeWidth={1.5} className="text-champagne" aria-hidden="true" />
                  <p className="mt-1.5 text-[0.58rem] uppercase tracking-[0.18em] text-alabaster/45">{s.label}</p>
                  <p className="text-[0.85rem] font-semibold text-alabaster">{s.value}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Features */}
          {(v.features?.length ?? 0) > 0 && (
            <section aria-labelledby="features-heading" className="mt-8">
              <h2 id="features-heading" className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-alabaster/45">Equipment &amp; features</h2>
              <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {v.features!.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[0.88rem] leading-6 text-alabaster/75">
                    <Check size={15} className="mt-1 shrink-0 text-pine" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Rental conditions */}
          <section aria-labelledby="conditions-heading" className="mt-8">
            <h2 id="conditions-heading" className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-alabaster/45">Rental conditions</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {CONDITIONS.map((c) => (
                <div key={c.title} className="rounded-lg border border-steel bg-carbon p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-alabaster">
                    <c.icon size={15} className="text-champagne" aria-hidden="true" /> {c.title}
                  </p>
                  <p className="mt-1.5 text-[0.8rem] leading-6 text-alabaster/65">{c.body}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[0.72rem] text-alabaster/50">
              Full terms: <Link href="/terms" className="text-champagne underline underline-offset-2">Terms &amp; Conditions of Hire</Link>.
            </p>
          </section>

          {/* Availability calendar */}
          <section aria-labelledby="availability-heading" className="mt-8">
            <h2 id="availability-heading" className="mb-3 text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-alabaster/45">Availability calendar</h2>
            <AvailabilityCalendar vehicleId={v.id} />
          </section>

          {/* Reviews */}
          <section className="mt-10" aria-labelledby="reviews-heading">
            <div className="flex items-center justify-between gap-4 border-b border-steel pb-4">
              <h2 id="reviews-heading" className="font-display text-2xl text-alabaster">From the drivers</h2>
            </div>
            {reviewList.length > 0 ? (
              <Reveal className="mt-5 space-y-5">
                {reviewList.map(({ review, firstName, lastName }) => (
                  <div data-reveal-item key={review.id} className="border-b border-steel pb-5">
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-carbon text-[0.7rem] font-semibold text-alabaster">
                        {firstName[0]}{lastName[0]}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-alabaster">{firstName} {lastName[0]}.</p>
                        <p className="flex items-center gap-2 text-[0.7rem] text-alabaster/50">
                          <Stars rating={review.rating} size={10} /> · {fmtDate(review.createdAt)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-alabaster">{review.title}</p>
                    <p className="mt-1 text-sm leading-6 text-alabaster/70">{review.body}</p>
                  </div>
                ))}
              </Reveal>
            ) : (
              <p className="mt-4 text-sm text-alabaster/55">No published reviews yet — this car is waiting for its story.</p>
            )}
            <ReviewForm vehicleId={v.id} isAuthed={!!user} loginNext={`/fleet/${slug}`} />
          </section>

          {/* Related vehicles */}
          {relatedRows.length > 0 && (
            <section aria-labelledby="related-heading" className="mt-12 border-t border-steel pt-8">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">Also in the house</p>
                  <h2 id="related-heading" className="mt-1.5 font-display text-2xl text-alabaster">Related vehicles</h2>
                </div>
                <Link href={`/fleet?category=${categorySlug ?? ""}`} className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-alabaster/50 hover:text-champagne">
                  All {categoryName} →
                </Link>
              </div>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {relatedRows.map(({ v: r, categoryName: rc }) => (
                  <VehicleCard
                    key={r.id}
                    v={{
                      slug: r.slug, make: r.make, model: r.model, year: r.year, dailyRate: r.dailyRate,
                      imageUrl: r.imageUrl, categoryName: rc, transmission: r.transmission, seats: r.seats,
                      powerBhp: r.powerBhp, available: r.available,
                      rating: relatedMap.get(r.id)?.avg ?? null, reviewCount: relatedMap.get(r.id)?.count ?? 0,
                    }}
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        {/* ── Reservation column ──────────────────────────────── */}
        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <div className="card-line p-6 shadow-[var(--shadow-card)]">
              <p className="text-[0.6rem] uppercase tracking-[0.24em] text-alabaster/45">Hire from</p>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-4xl text-alabaster">{gbp(v.dailyRate, { decimals: 0 })}</span>
                <span className="text-xs font-medium uppercase tracking-[0.18em] text-alabaster/45">/ day · VAT included</span>
              </p>
              <p className="mt-1 text-[0.72rem] text-alabaster/55">
                {gbp(v.deposit, { decimals: 0 })} refundable deposit due at handover
              </p>
              <div className="my-4 border-t border-steel" />
              <BookingWidget
                vehicleId={v.id}
                slug={v.slug}
                dailyRate={v.dailyRate}
                deposit={v.deposit}
                available={v.available}
                extras={extraRows}
                isAuthed={!!user}
                initial={{
                  pickupAt: str("pickupAt"),
                  returnAt: str("returnAt"),
                  pickupLocation: str("pickupLocation"),
                  returnLocation: str("returnLocation"),
                }}
              />
            </div>
            <p className="mt-3 text-center text-[0.68rem] uppercase tracking-[0.2em] text-alabaster/40">
              Free cancellation to 72h · Chauffeur available
            </p>
          </div>
        </aside>
      </div>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: `${v.make} ${v.model}`,
            description: v.description,
            image: gallery,
            brand: { "@type": "Brand", name: v.make },
            offers: {
              "@type": "Offer",
              priceCurrency: "GBP",
              price: v.dailyRate,
              availability: v.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            },
            aggregateRating:
              rating !== null ? { "@type": "AggregateRating", ratingValue: rating.toFixed(1), reviewCount } : undefined,
          }),
        }}
      />
    </div>
  );
}
