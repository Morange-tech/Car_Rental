import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import { ChevronLeft, ChevronRight, Plus, Pencil, SearchX } from "lucide-react";
import { db } from "@/db";
import { categories, vehicles } from "@/db/schema";
import { gbp } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";
import { AdminVehicleToggle, AdminDeleteVehicle } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Vehicles", robots: { index: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;
const PAGE_SIZE = 8;

export default async function AdminVehiclesPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = typeof sp.category === "string" ? sp.category : "";
  const avail = typeof sp.avail === "string" ? sp.avail : "";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const actor = await getSessionUser();
  const isAdmin = actor?.role === "admin";

  const conditions = [];
  if (q) {
    const like = `%${q.toLowerCase()}%`;
    conditions.push(or(sql`lower(${vehicles.make}) like ${like}`, sql`lower(${vehicles.model}) like ${like}`));
  }
  if (avail === "on") conditions.push(eq(vehicles.available, true));
  if (avail === "off") conditions.push(eq(vehicles.available, false));
  if (cat) conditions.push(eq(vehicles.categoryId, cat));
  const where = conditions.length ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(vehicles).where(where);
  const rows = await db
    .select({ v: vehicles, categoryName: categories.name, categoryId: categories.id })
    .from(vehicles)
    .leftJoin(categories, eq(vehicles.categoryId, categories.id))
    .where(where)
    .orderBy(asc(vehicles.make))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);

  const catRows = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const qs = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const merged = { q: q || undefined, category: cat || undefined, avail: avail || undefined, page: undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const s = params.toString();
    return s ? `/admin/vehicles?${s}` : "/admin/vehicles";
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Fleet register</p>
          <h1 className="mt-1 font-display text-2xl text-alabaster">Vehicles · {total}</h1>
        </div>
        <Link href="/admin/vehicles/new" className="btn btn-primary !px-4 !py-2.5 text-[0.7rem] uppercase tracking-[0.2em]">
          <Plus size={15} aria-hidden="true" /> Add vehicle
        </Link>
      </div>

      {/* Filters */}
      <form method="get" action="/admin/vehicles" className="card-line grid grid-cols-2 gap-3 p-4 lg:grid-cols-4 lg:items-end">
        <div className="col-span-2 lg:col-span-1">
          <label htmlFor="v-q" className="label label-dark">Search</label>
          <input id="v-q" name="q" defaultValue={q} placeholder="Make or model…" className="input" />
        </div>
        <div>
          <label htmlFor="v-cat" className="label label-dark">Class</label>
          <select id="v-cat" name="category" defaultValue={cat} className="input">
            <option value="">All classes</option>
            {catRows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="v-avail" className="label label-dark">Availability</label>
          <select id="v-avail" name="avail" defaultValue={avail} className="input">
            <option value="">Any</option>
            <option value="on">On the road</option>
            <option value="off">Withheld</option>
          </select>
        </div>
        <button type="submit" className="btn btn-primary !py-3 text-[0.68rem] uppercase tracking-[0.2em]">
          <SearchX size={14} aria-hidden="true" /> Apply
        </button>
      </form>

      <div className="card-line overflow-x-auto">
        <table className="table-base min-w-[860px]">
          <thead>
            <tr><th>Vehicle</th><th>Class</th><th className="text-right">Rate / day</th><th>Featured</th><th>Available</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map(({ v, categoryName }) => (
              <tr key={v.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-md">
                      <Image src={v.imageUrl} alt={`${v.make} ${v.model}`} fill sizes="80px" className="object-cover" />
                    </div>
                    <span>
                      <span className="block font-medium leading-tight">{v.make} {v.model}</span>
                      <span className="text-[0.68rem] text-titanium">{v.year} · {v.powerBhp} bhp · {v.location.split("—")[1]?.trim() ?? v.location}</span>
                    </span>
                  </div>
                </td>
                <td className="text-titanium">{categoryName}</td>
                <td className="text-right font-medium">{gbp(v.dailyRate)}</td>
                <td><AdminVehicleToggle vehicleId={v.id} field="featured" value={v.featured} onLabel="Featured" offLabel="Standard" /></td>
                <td><AdminVehicleToggle vehicleId={v.id} field="available" value={v.available} onLabel="On the road" offLabel="Withheld" /></td>
                <td>
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/vehicles/${v.id}/edit`} className="inline-flex items-center gap-1.5 rounded-md border border-steel px-2.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-titanium transition-colors hover:border-champagne hover:text-champagne">
                      <Pencil size={12} aria-hidden="true" /> Edit
                    </Link>
                    {isAdmin && <AdminDeleteVehicle vehicleId={v.id} />}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <SearchX size={24} className="mx-auto text-titanium/50" aria-hidden="true" />
                  <p className="mt-2 text-sm text-titanium">{q || cat || avail ? "No vehicles match these filters." : "The fleet register is empty."}</p>
                  {(q || cat || avail) && <Link href="/admin/vehicles" className="mt-2 inline-block text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-champagne hover:underline">Clear filters</Link>}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav aria-label="Vehicle pages" className="flex items-center justify-center gap-3">
          {page > 1 && (
            <Link href={qs({ page: String(page - 1) })} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-titanium hover:border-champagne hover:text-champagne">
              <ChevronLeft size={16} />
            </Link>
          )}
          <span className="text-[0.68rem] uppercase tracking-[0.2em] text-titanium">Page {page} of {totalPages}</span>
          {page < totalPages && (
            <Link href={qs({ page: String(page + 1) })} aria-label="Next page" className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-titanium hover:border-champagne hover:text-champagne">
              <ChevronRight size={16} />
            </Link>
          )}
        </nav>
      )}

      <p className="text-[0.7rem] text-titanium">Deleting vehicles is restricted to administrators and requires confirmation; vehicles with booking history must be marked unavailable instead.</p>
    </div>
  );
}
