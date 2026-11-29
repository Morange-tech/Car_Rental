"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Window {
  start: string;
  end: string;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * Live availability calendar. Reads real bookings from /api/availability and
 * marks reserved days; month navigation is client-side, data is server-side.
 */
export function AvailabilityCalendar({ vehicleId }: { vehicleId: string }) {
  const now = new Date();
  const [monthOffset, setMonthOffset] = useState(0);
  const [booked, setBooked] = useState<Window[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const viewDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  
  useEffect(() => {
    const load = async () => {
      const base = new Date();
      const rangeFrom = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
      const rangeTo = new Date(base.getFullYear(), base.getMonth() + monthOffset + 1, 1);
      const params = new URLSearchParams({
        vehicleId,
        from: rangeFrom.toISOString(),
        to: rangeTo.toISOString(),
      });

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/availability?${params.toString()}`);
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);
        const data = await res.json();
        setBooked(data.booked ?? []);
      } catch {
        setError("Could not load availability. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [vehicleId, monthOffset]);

  // Build the month grid (Monday-first)
  const firstWeekday = (viewDate.getDay() + 6) % 7;
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(viewDate.getFullYear(), viewDate.getMonth(), i + 1)),
  ];

  const isBooked = (d: Date) =>
    booked.some((w) => {
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dayEnd = new Date(dayStart.getTime() + 86_400_000);
      return dayStart < new Date(w.end) && dayEnd > new Date(w.start);
    });
  const isPast = (d: Date) => d < new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return (
    <div className="rounded-xl border border-steel bg-carbon p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="label !mb-0">Availability</p>
          <p className="font-display text-lg text-alabaster">
            {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMonthOffset((m) => Math.max(0, m - 1))}
            disabled={monthOffset === 0 || loading}
            aria-label="Previous month"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-alabaster/60 transition-colors hover:border-champagne hover:text-champagne disabled:opacity-30"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setMonthOffset((m) => m + 1)}
            disabled={loading || monthOffset >= 5}
            aria-label="Next month"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-steel text-alabaster/60 transition-colors hover:border-champagne hover:text-champagne disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span key={w} className="py-1 text-[0.58rem] font-bold uppercase tracking-[0.1em] text-alabaster/40">{w}</span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`e${i}`} aria-hidden="true" />;
          const bookedDay = isBooked(d);
          const past = isPast(d);
          return (
            <span
              key={d.toISOString()}
              title={bookedDay ? "Reserved" : past ? "Past" : "Available"}
              className={cn(
                "flex h-9 items-center justify-center rounded-md text-[0.78rem] transition-colors",
                bookedDay && "bg-steel text-alabaster/30 line-through",
                !bookedDay && past && "text-alabaster/20",
                !bookedDay && !past && "font-medium text-alabaster hover:bg-champagne/15"
              )}
            >
              {d.getDate()}
            </span>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-steel pt-3 text-[0.65rem] uppercase tracking-[0.16em] text-alabaster/50">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-steel" aria-hidden="true" /> Reserved</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-champagne bg-champagne/20" aria-hidden="true" /> Available</span>
        {loading && <span className="flex items-center gap-1.5 text-alabaster/40"><Loader2 size={11} className="animate-spin" aria-hidden="true" /> Updating</span>}
      </div>
      {error && <p role="status" className="mt-2 text-[0.72rem] text-red-300">{error}</p>}
    </div>
  );
}
