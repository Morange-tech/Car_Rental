import Link from "next/link";
import Image from "next/image";
import { gbp, Stars } from "@/lib/utils";

export interface VehicleCardData {
  slug: string;
  make: string;
  model: string;
  year: number;
  dailyRate: string;
  imageUrl: string;
  categoryName: string | null;
  transmission: string;
  seats: number;
  powerBhp: number;
  rating?: number | null;
  reviewCount?: number;
  available: boolean;
  /** Query string forwarded from the booking search (dates + locations). */
  query?: string;
}

export function VehicleCard({ v }: { v: VehicleCardData }) {
  return (
    <Link
      href={`/fleet/${v.slug}${v.query ?? ""}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-steel bg-carbon transition-all duration-300 hover:-translate-y-0.5 hover:border-champagne/60 hover:shadow-[0_24px_48px_-24px_rgba(16,17,20,0.45)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-carbon">
        <Image
          src={v.imageUrl}
          alt={`${v.year} ${v.make} ${v.model}`}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" aria-hidden="true" />
        {v.categoryName && (
          <span className="absolute left-3 top-3 rounded-sm bg-obsidian/70 px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-champagne-2 backdrop-blur-sm">
            {v.categoryName}
          </span>
        )}
        {!v.available && (
          <span className="absolute right-3 top-3 rounded-sm bg-carbon/95 px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-alabaster">
            Currently out
          </span>
        )}
        <div className="absolute bottom-3 left-3">
          <p className="text-[0.62rem] uppercase tracking-[0.24em] text-alabaster/70">{v.year}</p>
          <p className="font-display text-lg leading-tight text-alabaster">
            {v.make} <span className="font-semibold">{v.model}</span>
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[0.7rem] text-alabaster/55">
            {typeof v.rating === "number" && v.reviewCount ? (
              <>
                <Stars rating={v.rating} size={11} />
                <span>{v.rating.toFixed(1)} ({v.reviewCount})</span>
              </>
            ) : (
              <span className="italic text-alabaster/40">New to the fleet</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[0.7rem] text-alabaster/55">
            <span>{v.powerBhp} bhp</span>
            <span aria-hidden="true">·</span>
            <span>{v.seats} seats</span>
          </div>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-steel pt-3">
          <div>
            <p className="text-[0.58rem] uppercase tracking-[0.22em] text-alabaster/45">From</p>
            <p className="font-display text-xl text-alabaster">
              {gbp(v.dailyRate)} <span className="text-[0.65rem] font-sans font-medium uppercase tracking-wider text-alabaster/45">/ day</span>
            </p>
            <p className={`mt-0.5 flex items-center gap-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] ${v.available ? "text-pine" : "text-red-400"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${v.available ? "bg-pine" : "bg-red-500"}`} aria-hidden="true" />
              {v.available ? "Available now" : "Currently on hire"}
            </p>
          </div>
          <span className="shrink-0 rounded-md border border-steel px-3.5 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-alabaster transition-colors duration-300 group-hover:border-champagne group-hover:text-champagne">
            View details
          </span>
        </div>
      </div>
    </Link>
  );
}
