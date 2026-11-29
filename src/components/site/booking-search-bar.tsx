"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, ArrowLeftRight } from "lucide-react";

const LOCATIONS = ["London — Mayfair Flagship", "London — Canary Wharf", "London — Kensington Gallery"];

const pad = (n: number) => String(n).padStart(2, "0");
const toDateValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeValue = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Booking search: pickup/return location, date and time — submitted as a
 * plain GET to /fleet, which forwards the window to every vehicle page so
 * the reservation widget opens pre-priced with the member's exact dates.
 */
export function BookingSearchBar() {
  const router = useRouter();
  const defaults = useMemo(() => {
    const pickup = new Date();
    pickup.setDate(pickup.getDate() + 1);
    pickup.setHours(10, 0, 0, 0);
    const ret = new Date(pickup);
    ret.setDate(ret.getDate() + 3);
    ret.setHours(18, 0, 0, 0);
    return { pickup, ret };
  }, []);

  const [pickupLocation, setPickupLocation] = useState(LOCATIONS[0]);
  const [returnLocation, setReturnLocation] = useState(LOCATIONS[0]);
  const [pickupDate, setPickupDate] = useState(() => toDateValue(defaults.pickup));
  const [pickupTime, setPickupTime] = useState(() => toTimeValue(defaults.pickup));
  const [returnDate, setReturnDate] = useState(() => toDateValue(defaults.ret));
  const [returnTime, setReturnTime] = useState(() => toTimeValue(defaults.ret));
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const pickupAt = new Date(`${pickupDate}T${pickupTime}`);
    const returnAt = new Date(`${returnDate}T${returnTime}`);
    if (isNaN(pickupAt.getTime()) || isNaN(returnAt.getTime()) || returnAt <= pickupAt) {
      setError("The return must be later than the pick-up");
      return;
    }
    const params = new URLSearchParams({
      pickupAt: pickupAt.toISOString(),
      returnAt: returnAt.toISOString(),
      pickupLocation,
      returnLocation,
    });
    setError(null);
    router.push(`/fleet?${params.toString()}`);
  }

  const field = "w-full bg-transparent py-0 text-[0.92rem] font-medium text-alabaster outline-none placeholder:text-alabaster/35";
  const labelCls = "text-[0.58rem] font-bold uppercase tracking-[0.24em] text-alabaster/45";

  return (
    <form
      onSubmit={onSubmit}
      className="glass rounded-xl p-4 shadow-[var(--shadow-card)] sm:p-5"
      aria-label="Search availability"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_auto_auto_auto_auto_auto] lg:items-end lg:gap-0">
        {/* Locations */}
        <div className="lg:pr-5">
          <label htmlFor="bs-pickup-loc" className={labelCls}><MapPin size={11} className="mr-1 inline text-champagne" aria-hidden="true" />Pick-up</label>
          <select id="bs-pickup-loc" className={field} value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div className="relative lg:px-5">
          <label htmlFor="bs-return-loc" className={labelCls}>Return</label>
          <select id="bs-return-loc" className={field} value={returnLocation} onChange={(e) => setReturnLocation(e.target.value)}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
          <button
            type="button"
            aria-label="Swap pick-up and return locations"
            onClick={() => {
              setPickupLocation(returnLocation);
              setReturnLocation(pickupLocation);
            }}
            className="absolute right-2 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-steel text-alabaster/45 transition-all duration-[var(--dur-base)] hover:border-champagne hover:text-champagne lg:flex"
          >
            <ArrowLeftRight size={12} aria-hidden="true" />
          </button>
        </div>

        <Divider />

        <div className="lg:px-5">
          <label htmlFor="bs-pickup-date" className={labelCls}>Pick-up date</label>
          <input id="bs-pickup-date" type="date" className={field} value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} required />
        </div>
        <div className="lg:pr-5">
          <label htmlFor="bs-pickup-time" className={labelCls}>Time</label>
          <input id="bs-pickup-time" type="time" className={field} value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} required />
        </div>

        <Divider />

        <div className="lg:px-5">
          <label htmlFor="bs-return-date" className={labelCls}>Return date</label>
          <input id="bs-return-date" type="date" className={field} min={pickupDate} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} required />
        </div>
        <div className="lg:pr-5">
          <label htmlFor="bs-return-time" className={labelCls}>Time</label>
          <input id="bs-return-time" type="time" className={field} value={returnTime} onChange={(e) => setReturnTime(e.target.value)} required />
        </div>

        <Divider />

        <div className="lg:pl-4">
          <button type="submit" className="btn btn-primary w-full !py-3.5 text-[0.72rem] uppercase tracking-[0.24em]">
            <Search size={15} aria-hidden="true" /> Search
          </button>
        </div>
      </div>

      {error && <p role="alert" className="mt-3 text-[0.75rem] text-red-300">{error}</p>}
    </form>
  );
}

function Divider() {
  return <span aria-hidden="true" className="hidden h-10 w-px bg-steel lg:block" />;
}
