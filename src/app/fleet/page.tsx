import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, like, lte, or, sql, avg, count } from "drizzle-orm";
import { db } from "@/db";
import { categories, reviews, vehicles } from "@/db/schema";
import { VehicleCard } from "@/components/fleet/vehicle-card";
import { ChevronLeft, ChevronRight, SearchX, SlidersHorizontal } from "lucide-react";

export const metadata: Metadata = {
  title: "The Fleet — Supercars, Grand Tourers & Ultra-Luxury Saloons",
  description:
    "Browse London's most distinguished rental fleet: Porsche, Ferrari, Aston Martin, Maybach, Range Rover and more. Daily rates, live availability and instant reservation.",
};

export const dynamic = "force-dynamic";

const PAGE_SIZE = 9;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function FleetPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const q = str("q")?.trim() ?? "";
  const category = str("category") ?? "";
  const transmission = str("transmission") ?? "";
  const fuel = str("fuel") ?? "";
  const maxPrice = Number(str("maxPrice") ?? "") || undefined;
  const sort = str("sort") ?? "featured";
  const page = Math.max(1, Number(str("page") ?? "1") || 1);

  const conditions = [];
  if (q) {
    const likeQ = `%${q.toLowerCase()}%`;
    conditions.push(or(like(sql`lower(${vehicles.make})`, likeQ), like(sql`lower(${vehicles.model})`, likeQ)));
  }
  if (category) conditions.push(eq(categories.slug, category));
  if (transmission) conditions.push(eq(vehicles.transmission, transmission));
  if (fuel) conditions.push(eq(vehicles.fuelType, fuel));
  if (maxPrice) conditions.push(lte(vehicles.dailyRate, String(maxPrice)));
  const where = conditions.length ? and(...conditions) : undefined;

  const orderBy =
    sort === "price-asc" ? asc(vehicles.dailyRate)
    : sort === "price-desc" ? desc(vehicles.dailyRate)
    : sort === "power" ? desc(vehicles.powerBhp)
    : [desc(vehicles.featured), asc(vehicles.dailyRate)];

  const [{ total }] = await db
    .select({ total: count() })
    .from(vehicles)
    .leftJoin(categories, eq(vehicles.categoryId, categories.id))
    .where(where);

  const rows = await db
    .select({ v: vehicles, categoryName: categories.name })
    .from(vehicles)
    .leftJoin(categories, eq(vehicles.categoryId, categories.id))
    .where(where)
    .orderBy(...(Array.isArray(orderBy) ? orderBy : [orderBy]))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const ratingRows = await db
    .select({ vehicleId: reviews.vehicleId, avg: avg(reviews.rating), count: count() })
    .from(reviews)
    .where(eq(reviews.approved, true))
    .groupBy(reviews.vehicleId);
  const ratingMap = new Map(ratingRows.map((r) => [r.vehicleId, { avg: Number(r.avg), count: r.count }]));

  const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Booking-search window forwarded from the homepage — carried into every
  // vehicle link so the reservation widget opens pre-priced with these dates.
  const win = { pickupAt: str("pickupAt"), returnAt: str("returnAt"), pickupLocation: str("pickupLocation"), returnLocation: str("returnLocation") };
  const hasWindow = Boolean(win.pickupAt && win.returnAt);
  const winQs = hasWindow
    ? "?" + new URLSearchParams(Object.entries(win).filter(([, v]) => v) as [string, string][]).toString()
    : "";
  const fmtWindow = (iso?: string) =>
    iso
      ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
      : "";

  const qs = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      q: q || undefined, category: category || undefined, transmission: transmission || undefined,
      fuel: fuel || undefined, maxPrice: maxPrice ? String(maxPrice) : undefined,
      sort: sort !== "featured" ? sort : undefined, page: undefined,
      ...patch,
    };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/fleet?${s}` : "/fleet";
  };

  const selectCls = "input w-full !bg-carbon";

  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      {/* Header */}
      <div className="border-b border-steel bg-obsidian text-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:py-16">
          <p className="eyebrow">12 Berkeley Square · Since 1987</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight sm:text-5xl">
            The <span className="italic text-champagne-2">Fleet</span>
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-alabaster/65">
            Eleven of our finest machines are shown here. Every vehicle is detailed, fuelled and
            delivered with a full handover — filter by class, energy or budget.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6">
        {/* Filter bar (GET form — no client JS required) */}
        <form method="get" action="/fleet" className="card-line grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6 lg:items-end">
          <div className="col-span-2 sm:col-span-3 lg:col-span-1">
            <label htmlFor="q" className="label">Search</label>
            <input id="q" name="q" defaultValue={q} placeholder="Make or model…" className="input" />
          </div>
          <div>
            <label htmlFor="category" className="label">Class</label>
            <select id="category" name="category" defaultValue={category} className={selectCls}>
              <option value="">All classes</option>
              {cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="transmission" className="label">Gearbox</label>
            <select id="transmission" name="transmission" defaultValue={transmission} className={selectCls}>
              <option value="">Any</option>
              <option value="Automatic">Automatic</option>
              <option value="PDK Automatic">PDK</option>
              <option value="Manual">Manual</option>
            </select>
          </div>
          <div>
            <label htmlFor="fuel" className="label">Energy</label>
            <select id="fuel" name="fuel" defaultValue={fuel} className={selectCls}>
              <option value="">Any</option>
              <option>Petrol</option>
              <option>Diesel</option>
              <option>Hybrid</option>
              <option>Electric</option>
            </select>
          </div>
          <div>
            <label htmlFor="maxPrice" className="label">Max £ / day</label>
            <input id="maxPrice" name="maxPrice" type="number" min={0} step={25} defaultValue={maxPrice ?? ""} placeholder="Any" className="input" />
          </div>
          <div className="col-span-2 flex items-end gap-2 sm:col-span-3 lg:col-span-1">
            <div className="flex-1">
              <label htmlFor="sort" className="label">Sort</label>
              <select id="sort" name="sort" defaultValue={sort} className={selectCls}>
                <option value="featured">House picks</option>
                <option value="price-asc">Price · low to high</option>
                <option value="price-desc">Price · high to low</option>
                <option value="power">Most powerful</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary !px-3.5 !py-2.5" aria-label="Apply filters">
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span className="hidden xl:inline text-xs uppercase tracking-[0.15em]">Apply</span>
            </button>
          </div>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-alabaster/55">
          <p>{total} {total === 1 ? "vehicle" : "vehicles"} match{total === 1 ? "es" : ""}</p>
          <div className="flex flex-wrap items-center gap-4">
            {(q || category || transmission || fuel || maxPrice) && (
              <Link href={hasWindow ? `/fleet?${new URLSearchParams(Object.entries(win).filter(([, v]) => v) as [string, string][]).toString()}` : "/fleet"} className="font-semibold uppercase tracking-[0.18em] text-champagne hover:text-alabaster">
                Clear filters
              </Link>
            )}
          </div>
        </div>

        {hasWindow && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-champagne/40 bg-champagne/10 px-4 py-3">
            <p className="text-[0.78rem] leading-5 text-alabaster/75">
              <span className="font-semibold uppercase tracking-[0.14em] text-alabaster">Requested window</span>
              {" · "}{fmtWindow(win.pickupAt)} → {fmtWindow(win.returnAt)}
              {win.pickupLocation && ` · ${win.pickupLocation}`}
              <span className="block text-[0.7rem] text-alabaster/55">Pick a vehicle below — the reservation form opens with these dates and locations already filled in.</span>
            </p>
            <Link href="/#booking" className="shrink-0 rounded-md border border-steel px-3.5 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-alabaster hover:border-champagne hover:text-champagne">
              Edit search
            </Link>
          </div>
        )}

        {/* Results */}
        {rows.length > 0 ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map(({ v, categoryName }) => (
              <VehicleCard
                key={v.id}
                v={{
                  slug: v.slug, make: v.make, model: v.model, year: v.year, dailyRate: v.dailyRate,
                  imageUrl: v.imageUrl, categoryName, transmission: v.transmission, seats: v.seats,
                  powerBhp: v.powerBhp, available: v.available,
                  rating: ratingMap.get(v.id)?.avg ?? null, reviewCount: ratingMap.get(v.id)?.count ?? 0,
                  query: winQs,
                }}
              />
            ))}
          </div>
        ) : (
          <div className="card-line mt-5 flex flex-col items-center gap-3 p-16 text-center">
            <SearchX size={28} className="text-alabaster/25" aria-hidden="true" />
            <p className="font-display text-xl text-alabaster">Nothing matches — yet</p>
            <p className="max-w-sm text-sm text-alabaster/55">Our concierge can source any car on request, even off-fleet. <Link href="/contact" className="text-champagne underline-offset-2 hover:underline">Ask us</Link>.</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
            {page > 1 && (
              <Link href={qs({ page: String(page - 1) })} className="btn btn-outline !px-3 !py-2" aria-label="Previous page">
                <ChevronLeft size={16} />
              </Link>
            )}
            <span className="text-xs uppercase tracking-[0.2em] text-alabaster/60">Page {page} of {totalPages}</span>
            {page < totalPages && (
              <Link href={qs({ page: String(page + 1) })} className="btn btn-outline !px-3 !py-2" aria-label="Next page">
                <ChevronRight size={16} />
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
