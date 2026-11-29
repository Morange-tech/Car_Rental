"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, BadgePercent, ShieldCheck, Info } from "lucide-react";
import { gbp, cn } from "@/lib/utils";

export interface WidgetExtra {
  id: string;
  name: string;
  description: string | null;
  pricePerDay: string | null;
  priceFlat: string | null;
}

interface QuoteResponse {
  days: number;
  subtotal: number;
  extrasTotal: number;
  discount: number;
  total: number;
  vat: number;
  deposit: number;
  promoValid: boolean;
  promoMessage: string | null;
}

const LOCATIONS = ["London — Mayfair Flagship", "London — Canary Wharf", "London — Kensington Gallery"];

function localInputValue(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function BookingWidget({
  vehicleId,
  slug,
  dailyRate,
  deposit,
  available,
  extras,
  isAuthed,
  initial,
}: {
  vehicleId: string;
  slug: string;
  dailyRate: string;
  deposit: string;
  available: boolean;
  extras: WidgetExtra[];
  isAuthed: boolean;
  initial?: { pickupAt?: string; returnAt?: string; pickupLocation?: string; returnLocation?: string };
}) {
  const router = useRouter();
  const baseId = useId();
  const now = useMemo(() => new Date(), []);
  const tomorrow = useMemo(() => {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return d;
  }, [now]);
  const defaultReturn = useMemo(() => {
    const d = new Date(tomorrow);
    d.setDate(d.getDate() + 3);
    d.setHours(18, 0, 0, 0);
    return d;
  }, [tomorrow]);

  const parseInitial = (iso?: string) => {
    if (!iso) return null;
    const d = new Date(iso);
    return isNaN(d.getTime()) ? null : d;
  };
  const [pickupAt, setPickupAt] = useState(() => {
    const d = parseInitial(initial?.pickupAt);
    return d && d.getTime() >= now.getTime() ? localInputValue(d) : localInputValue(tomorrow);
  });
  const [returnAt, setReturnAt] = useState(() => {
    const d = parseInitial(initial?.returnAt);
    return d && d.getTime() > new Date(pickupAt || 0).getTime() ? localInputValue(d) : localInputValue(defaultReturn);
  });
  const [pickupLocation, setPickupLocation] = useState(
    initial?.pickupLocation && LOCATIONS.includes(initial.pickupLocation) ? initial.pickupLocation : LOCATIONS[0]
  );
  const [returnLocation, setReturnLocation] = useState(
    initial?.returnLocation && LOCATIONS.includes(initial.returnLocation) ? initial.returnLocation : LOCATIONS[0]
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const toggleExtra = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const runQuote = useCallback(async () => {
    if (!pickupAt || !returnAt) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setQuoting(true);
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId, pickupAt, returnAt, extraIds: selected, promoCode: appliedPromo || null }),
        signal: ctrl.signal,
      });
      const data = await res.json();
      if (res.ok) {
        setQuote(data);
        setError(null);
      } else {
        setQuote(null);
        setError(data.error ?? "Unable to price this selection");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError("Pricing is temporarily unavailable");
    } finally {
      setQuoting(false);
    }
  }, [vehicleId, pickupAt, returnAt, selected, appliedPromo]);

  useEffect(() => {
    const t = setTimeout(runQuote, 350);
    return () => clearTimeout(t);
  }, [runQuote]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId,
          pickupAt,
          returnAt,
          pickupLocation,
          returnLocation,
          extraIds: selected,
          promoCode: appliedPromo || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Reservation failed — please try again");
        setSubmitting(false);
        return;
      }
      router.push(`/checkout/${data.bookingId}`);
    } catch {
      setError("Network error — please try again");
      setSubmitting(false);
    }
  }

  const minNow = localInputValue(now);

  if (!available) {
    return (
      <div className="rounded-lg border border-steel bg-carbon/60 p-5 text-center">
        <p className="font-display text-lg text-alabaster">Currently out on the road</p>
        <p className="mt-1 text-sm text-alabaster/60">This vehicle is reserved — speak to the concierge and we will source an equivalent below.</p>
        <a href="tel:+442079460000" className="btn btn-primary mt-4 text-xs uppercase tracking-[0.2em]">020 7946 0000</a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" aria-describedby={`${baseId}-fineprint`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-pickup-loc`} className="label">Collection point</label>
          <select id={`${baseId}-pickup-loc`} className="input" value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${baseId}-pickup`} className="label">Pick-up</label>
          <input id={`${baseId}-pickup`} type="datetime-local" className="input" min={minNow} value={pickupAt} onChange={(e) => setPickupAt(e.target.value)} required />
        </div>
        <div>
          <label htmlFor={`${baseId}-return`} className="label">Return</label>
          <input id={`${baseId}-return`} type="datetime-local" className="input" min={pickupAt} value={returnAt} onChange={(e) => setReturnAt(e.target.value)} required />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${baseId}-return-loc`} className="label">Return point</label>
          <select id={`${baseId}-return-loc`} className="input" value={returnLocation} onChange={(e) => setReturnLocation(e.target.value)}>
            {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </div>
      </div>

      {/* Extras */}
      <fieldset>
        <legend className="label">Add to your hire</legend>
        <div className="mt-1 grid gap-1.5">
          {extras.map((extra) => {
            const price = extra.pricePerDay
              ? `${gbp(extra.pricePerDay, { decimals: 2 })} / day`
              : `${gbp(extra.priceFlat ?? "0", { decimals: 2 })} flat`;
            const checked = selected.includes(extra.id);
            return (
              <label
                key={extra.id}
                htmlFor={`${baseId}-${extra.id}`}
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-left transition-colors",
                  checked ? "border-champagne bg-champagne/10" : "border-steel hover:border-champagne/50"
                )}
              >
                <input
                  id={`${baseId}-${extra.id}`}
                  type="checkbox"
                  className="mt-0.5 accent-[#D4AF37]"
                  checked={checked}
                  onChange={() => toggleExtra(extra.id)}
                />
                <span className="flex-1">
                  <span className="flex items-center justify-between gap-2 text-[0.82rem] font-medium text-alabaster">
                    {extra.name}
                    <span className="whitespace-nowrap text-[0.72rem] font-semibold text-alabaster/60">+{price}</span>
                  </span>
                  {extra.description && <span className="mt-0.5 block text-[0.7rem] leading-snug text-alabaster/50">{extra.description}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Promo */}
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <label htmlFor={`${baseId}-promo`} className="label">Promo code</label>
          <input
            id={`${baseId}-promo`}
            className="input uppercase"
            placeholder="AURELIA10"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
          />
        </div>
        <button
          type="button"
          className="btn btn-outline !px-3 !py-2.5 text-[0.68rem] uppercase tracking-[0.18em]"
          onClick={() => setAppliedPromo(promoCode.trim())}
        >
          Apply
        </button>
      </div>
      {quote?.promoMessage && (
        <p className={cn("flex items-center gap-1.5 text-[0.72rem]", quote.promoValid ? "text-pine" : "text-red-300")}>
          <BadgePercent size={13} aria-hidden="true" /> {quote.promoMessage}
        </p>
      )}

      {/* Summary */}
      <div className="rounded-lg border border-steel bg-carbon/50 p-4 text-sm" aria-live="polite">
        {quoting && !quote && <p className="text-alabaster/50">Pricing your hire…</p>}
        {quote && (
          <dl className="space-y-1.5">
            <div className="flex justify-between text-alabaster/65">
              <dt>{gbp(dailyRate)} × {quote.days} {quote.days === 1 ? "day" : "days"}</dt>
              <dd>{gbp(quote.subtotal, { decimals: 2 })}</dd>
            </div>
            {quote.extrasTotal > 0 && (
              <div className="flex justify-between text-alabaster/65"><dt>Extras</dt><dd>{gbp(quote.extrasTotal, { decimals: 2 })}</dd></div>
            )}
            {quote.discount > 0 && (
              <div className="flex justify-between text-pine"><dt>Member discount</dt><dd>−{gbp(quote.discount, { decimals: 2 })}</dd></div>
            )}
            <div className="flex justify-between text-[0.7rem] text-alabaster/45"><dt>Includes VAT</dt><dd>{gbp(quote.vat, { decimals: 2 })}</dd></div>
            <div className="flex items-baseline justify-between border-t border-steel pt-2">
              <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-alabaster/60">Total</dt>
              <dd className="font-display text-2xl text-alabaster">{gbp(quote.total, { decimals: 2 })}</dd>
            </div>
            <p className="text-[0.68rem] leading-snug text-alabaster/50">
              + {gbp(deposit, { decimals: 0 })} refundable deposit, due at handover by card pre-authorisation.
            </p>
          </dl>
        )}
      </div>

      {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-[0.8rem] text-red-300">{error}</p>}

      {isAuthed ? (
        <button type="submit" disabled={submitting || quoting || !quote} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em] disabled:cursor-not-allowed disabled:opacity-60">
          {submitting ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Reserving…</> : "Reserve — pay securely"}
        </button>
      ) : (
        <Link href={`/login?next=/fleet/${slug}`} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em]">
          Sign in to reserve
        </Link>
      )}
      <p id={`${baseId}-fineprint`} className="flex items-start gap-1.5 text-[0.68rem] leading-snug text-alabaster/50">
        <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
        Estimate shown is re-verified server-side at reservation. Free cancellation until 72h before pick-up; 50% until 24h.
      </p>
      <p className="flex items-center justify-center gap-1.5 text-[0.68rem] text-alabaster/45">
        <ShieldCheck size={12} className="text-pine" aria-hidden="true" /> 256-bit encrypted · PCI-aware demo gateway
      </p>
    </form>
  );
}
