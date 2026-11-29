import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ChevronRight, PhoneCall, CarFront, Crown, KeyRound,
  UserCheck, PlaneLanding, Building2, CalendarRange, Gem,
} from "lucide-react";
import { eq, avg, count, desc } from "drizzle-orm";
import { db } from "@/db";
import { categories, reviews, users, vehicles } from "@/db/schema";
import { HeroSection } from "@/components/site/hero-section";
import { BookingSearchBar } from "@/components/site/booking-search-bar";
import { VehicleCard } from "@/components/fleet/vehicle-card";
import { Reveal, Parallax } from "@/components/motion/reveal";

export const metadata: Metadata = {
  title: "Aurelia Motors | Drive Beyond Ordinary — Premium Car Rental in London",
  description:
    "Discover a new standard of premium mobility: supercars, grand tourers and ultra-luxury saloons delivered with white-glove concierge service across London. Mayfair flagship since 1987.",
};

export const dynamic = "force-dynamic";

async function getFeatured() {
  try {
    const rows = await db
      .select({ v: vehicles, categoryName: categories.name })
      .from(vehicles)
      .leftJoin(categories, eq(vehicles.categoryId, categories.id))
      .where(eq(vehicles.featured, true))
      .limit(3);
    const ratingRows = await db
      .select({ vehicleId: reviews.vehicleId, avg: avg(reviews.rating), count: count() })
      .from(reviews)
      .where(eq(reviews.approved, true))
      .groupBy(reviews.vehicleId);
    const ratingMap = new Map(ratingRows.map((r) => [r.vehicleId, { avg: Number(r.avg), count: r.count }]));
    return rows.map(({ v, categoryName }) => ({
      ...v,
      categoryName,
      rating: ratingMap.get(v.id)?.avg ?? null,
      reviewCount: ratingMap.get(v.id)?.count ?? 0,
    }));
  } catch (err) {
    console.error("[home] featured query failed", err);
    return [];
  }
}

async function getTestimonials() {
  try {
    return await db
      .select({ review: reviews, author: users, vehicle: vehicles })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .innerJoin(vehicles, eq(reviews.vehicleId, vehicles.id))
      .where(eq(reviews.approved, true))
      .orderBy(desc(reviews.createdAt))
      .limit(3);
  } catch (err) {
    console.error("[home] reviews query failed", err);
    return [];
  }
}

const pillars = [
  {
    n: "01",
    title: "White-glove concierge",
    body: "From first call to final drop-off, a dedicated concierge handles delivery, collection, routes and restaurant bookings. Fifteen-minute response, day or night.",
    icon: KeyRound,
  },
  {
    n: "02",
    title: "Flawless machines",
    body: "Every car passes a 214-point preparation: PPF inspection, concours detail, full fluid service, fresh fuel and a charged battery — verified twice, documented always.",
    icon: Crown,
  },
  {
    n: "03",
    title: "Total discretion",
    body: "Unmarked cars on request, sealed paperwork, NDA-trained staff. Your journeys remain entirely your own — as is our habit.",
    icon: CarFront,
  },
];

const services = [
  { icon: UserCheck, title: "Chauffeur service", body: "NDA-trained drivers, hourly or day hire, saloon to Maybach.", href: "/services" },
  { icon: CarFront, title: "Self-drive rental", body: "The full fleet, delivered fuelled and detailed, keys in hand.", href: "/fleet" },
  { icon: PlaneLanding, title: "Airport pickup", body: "Flight-tracked Meet & Greet at Heathrow, Gatwick, City and Stansted.", href: "/services" },
  { icon: Building2, title: "Corporate rental", body: "Net-30 accounts, pooled allocations, a named account manager.", href: "/services" },
  { icon: CalendarRange, title: "Long-term rental", body: "Monthly programmes for boards, film units and extended stays.", href: "/services" },
  { icon: Gem, title: "Special occasions", body: "Weddings, premieres and anniversaries, ribbon and bows included.", href: "/services" },
];

export default async function HomePage() {
  const [featured, testimonials] = await Promise.all([getFeatured(), getTestimonials()]);

  return (
    <>
      <HeroSection />

      {/* ── 3. Booking search ─────────────────────────────────── */}
      <section id="booking" className="relative scroll-mt-20 bg-obsidian text-alabaster">
        <div className="grain relative mx-auto max-w-7xl px-5 pb-16 pt-14 sm:px-6 lg:pb-20 lg:pt-16">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Reserve in seconds</p>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight sm:text-4xl">
                When, where, <span className="italic text-champagne-2">and in what.</span>
              </h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-alabaster/55">
              Availability is checked server-side against the live calendar — what you see is what you get.
            </p>
          </Reveal>
          <Reveal className="mt-7" y={24} delay={0.1}>
            <BookingSearchBar />
          </Reveal>
        </div>
      </section>

      {/* ── Stat band ─────────────────────────────────────────── */}
      <section aria-label="Aurelia at a glance" className="border-b border-steel bg-[#09090b] text-alabaster">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-steel sm:grid-cols-4">
          {[
            ["38", "years in Mayfair"],
            ["42", "master-prepared vehicles"],
            ["1,280+", "five-star reviews"],
            ["15 min", "concierge response"],
          ].map(([n, label]) => (
            <div key={label} className="px-4 py-6 text-center sm:py-8">
              <p className="font-display text-2xl text-champagne-2 sm:text-3xl">{n}</p>
              <p className="mt-1 text-[0.6rem] uppercase tracking-[0.18em] text-alabaster/55 sm:text-[0.66rem]">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 4. Featured fleet ─────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:py-20">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Highlighted by the House</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">
              This season&apos;s <span className="italic text-champagne">featured fleet</span>
            </h2>
          </div>
          <Link href="/fleet" className="group flex items-center gap-1.5 text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-alabaster/70 transition-colors hover:text-champagne">
            View all 11 vehicles
            <ChevronRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </Reveal>

        {featured.length > 0 ? (
          <Reveal className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <div data-reveal-item key={v.id}>
                <VehicleCard
                  v={{
                    slug: v.slug,
                    make: v.make,
                    model: v.model,
                    year: v.year,
                    dailyRate: v.dailyRate,
                    imageUrl: v.imageUrl,
                    categoryName: v.categoryName,
                    transmission: v.transmission,
                    seats: v.seats,
                    powerBhp: v.powerBhp,
                    rating: v.rating,
                    reviewCount: v.reviewCount,
                    available: v.available,
                  }}
                />
              </div>
            ))}
          </Reveal>
        ) : (
          <p className="mt-8 text-sm text-alabaster/60">The fleet is being prepared — please visit again shortly.</p>
        )}
      </section>

      {/* ── 5. Brand experience (editorial, asymmetric) ────────── */}
      <section className="overflow-hidden bg-obsidian text-alabaster">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">The Aurelia standard</p>
            <h2 className="mt-3 font-display text-3xl font-medium leading-tight sm:text-[2.75rem]">
              Not a rental company.<br /><span className="italic text-champagne-2">A private automotive house.</span>
            </h2>
            <div className="mt-6 space-y-4 text-[0.95rem] leading-7 text-alabaster/65">
              <p>
                We are not in the business of renting cars. We are in the business of lending our finest
                possessions — briefly, lovingly, and entirely without compromise. Thirty-eight years on,
                that rule has not moved a millimetre.
              </p>
              <p>
                Every vehicle passes 214 inspection points before it reaches you, and every booking is
                handled by a named concierge — never a call centre, never a queue.
              </p>
            </div>
            <Link href="/about" className="group mt-7 inline-flex items-center gap-2 text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-champagne-2 hover:text-alabaster">
              Read the story of the House
              <ChevronRight size={15} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>

            <div className="mt-9 grid gap-6 border-t border-steel pt-7 sm:grid-cols-3">
              {pillars.map((p) => (
                <div key={p.n}>
                  <p.icon size={18} strokeWidth={1.5} className="text-champagne" aria-hidden="true" />
                  <p className="mt-2 font-display text-base">{p.title}</p>
                  <p className="mt-1 text-[0.78rem] leading-5 text-alabaster/50">{p.body}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="relative lg:col-span-7" y={40}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg lg:aspect-[16/11]">
              <Parallax amount={70} className="absolute inset-[-6%]">
                <Image
                  src="https://images.pexels.com/photos/32535764/pexels-photo-32535764.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1100&w=1800"
                  alt="Aurelia Motors showroom, filmed under gallery lighting"
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </Parallax>
              <div className="pointer-events-none absolute inset-0 border border-steel" aria-hidden="true" />
            </div>
            <div className="mt-4 flex items-center justify-between text-[0.62rem] uppercase tracking-[0.24em] text-alabaster/40">
              <span>12 Berkeley Square — the showroom</span>
              <span className="hidden sm:block">Fig. 01 · Handover lounge</span>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 6. Services ───────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:py-20">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Beyond the rental</p>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">Our services</h2>
          </div>
          <Link href="/services" className="text-[0.75rem] font-semibold uppercase tracking-[0.2em] text-alabaster/70 transition-colors hover:text-champagne">
            Full service folio →
          </Link>
        </Reveal>
        <Reveal className="mt-8 grid gap-px overflow-hidden rounded-xl border border-steel bg-steel sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <Link
              data-reveal-item
              key={s.title}
              href={s.href}
              className="group bg-carbon p-6 transition-colors duration-300 hover:bg-steel"
            >
              <s.icon size={22} strokeWidth={1.4} className="text-champagne transition-transform duration-300 group-hover:-translate-y-0.5" aria-hidden="true" />
              <p className="mt-4 font-display text-lg text-alabaster">{s.title}</p>
              <p className="mt-1.5 text-[0.85rem] leading-6 text-alabaster/60">{s.body}</p>
              <span className="mt-4 inline-block text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-alabaster/40 transition-colors group-hover:text-champagne">Discover →</span>
            </Link>
          ))}
        </Reveal>
      </section>

      {/* ── 7. Testimonials (genuine, from the database) ──────── */}
      <section className="border-y border-steel bg-carbon">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:py-20">
          <Reveal>
            <p className="eyebrow text-center">Words from those who have driven</p>
            <h2 className="mt-2 text-center font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">
              Verified <span className="italic text-champagne">member reviews</span>
            </h2>
            <p className="mt-2 text-center text-[0.7rem] uppercase tracking-[0.2em] text-alabaster/40">
              Published by our editors · every review tied to a completed hire
            </p>
          </Reveal>

          {testimonials.length > 0 ? (
            <Reveal className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map(({ review, author, vehicle }) => (
                <figure data-reveal-item key={review.id} className="flex flex-col justify-between rounded-xl border border-steel p-6 transition-shadow duration-300 hover:shadow-[var(--shadow-card)]">
                  <div>
                    <span className="text-champagne" aria-label={`Rated ${review.rating} out of 5`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span>
                    <blockquote className="mt-3 font-display text-[1.05rem] italic leading-7 text-alabaster/85">“{review.body}”</blockquote>
                  </div>
                  <figcaption className="mt-6 border-t border-steel pt-4">
                    <p className="text-sm font-semibold text-alabaster">{author.firstName} {author.lastName}.</p>
                    <p className="text-[0.7rem] uppercase tracking-[0.14em] text-alabaster/45">
                      {vehicle.make} {vehicle.model} · {review.title}
                    </p>
                  </figcaption>
                </figure>
              ))}
            </Reveal>
          ) : (
            <p className="mt-10 text-center text-sm text-alabaster/50">Reviews are published once our editors verify each hire.</p>
          )}
        </div>
      </section>

      {/* ── 8. Final CTA ──────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="relative min-h-[440px]">
          <Image
            src="https://images.pexels.com/photos/25811935/pexels-photo-25811935.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=2000"
            alt="Grand tourers gathered in the English countryside at dawn"
            fill
            sizes="100vw"
            className="object-cover object-[50%_55%]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/70 to-obsidian/15" aria-hidden="true" />
          <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-center px-5 py-20 text-alabaster sm:px-6">
            <p className="eyebrow">The keys are waiting</p>
            <h2 className="mt-3 max-w-lg font-display text-3xl font-medium leading-[1.1] sm:text-5xl">
              Your next drive is <span className="italic text-champagne-2">one reservation away.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-alabaster/70">
              Select your dates now, or let the concierge compose the weekend for you — either way,
              the keys are warmed and waiting.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/fleet" className="btn btn-gold !px-7 text-[0.78rem] uppercase tracking-[0.22em]">
                Explore our fleet <ChevronRight size={16} aria-hidden="true" />
              </Link>
              <a href="#booking" className="btn btn-ghost !px-7 text-[0.78rem] uppercase tracking-[0.22em]">
                <PhoneCall size={15} aria-hidden="true" /> Book with concierge
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "AutoRental",
            name: "Aurelia Motors",
            telephone: "+44 20 7946 0000",
            address: {
              "@type": "PostalAddress",
              streetAddress: "12 Berkeley Square",
              addressLocality: "London",
              postalCode: "W1J 6BR",
              addressCountry: "GB",
            },
            aggregateRating: { "@type": "AggregateRating", ratingValue: "4.9", reviewCount: 1280 },
            priceRange: "££££",
          }),
        }}
      />
    </>
  );
}
