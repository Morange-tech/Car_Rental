"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, Loader2, LockKeyhole } from "lucide-react";

export function CardForm({ bookingId, total }: { bookingId: string; total: string }) {
  const router = useRouter();
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatNumber = (v: string) =>
    v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
  const formatExpiry = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 4);
    return d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId, cardName, cardNumber, expiry, cvc }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Payment declined — please try another card");
        setLoading(false);
        return;
      }
      router.push(`/booking/${bookingId}`);
      router.refresh();
    } catch {
      setError("Network error — no money was moved. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="flex items-center justify-between border-b border-steel pb-4">
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-alabaster/70">
          <LockKeyhole size={14} aria-hidden="true" /> Secure payment
        </p>
        <CreditCard size={20} className="text-champagne-2" aria-hidden="true" />
      </div>

      <div>
        <label htmlFor="cardName" className="label label-dark">Name on card</label>
        <input id="cardName" className="input input-dark" required autoComplete="cc-name" value={cardName} onChange={(e) => setCardName(e.target.value)} placeholder="J WHITMORE" />
      </div>
      <div>
        <label htmlFor="cardNumber" className="label label-dark">Card number</label>
        <input id="cardNumber" className="input input-dark font-mono tracking-widest" required inputMode="numeric" autoComplete="cc-number" value={cardNumber} onChange={(e) => setCardNumber(formatNumber(e.target.value))} placeholder="4242 4242 4242 4242" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="expiry" className="label label-dark">Expiry</label>
          <input id="expiry" className="input input-dark font-mono" required inputMode="numeric" autoComplete="cc-exp" value={expiry} onChange={(e) => setExpiry(formatExpiry(e.target.value))} placeholder="12/28" />
        </div>
        <div>
          <label htmlFor="cvc" className="label label-dark">CVC</label>
          <input id="cvc" className="input input-dark font-mono" required inputMode="numeric" autoComplete="cc-csc" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="123" />
        </div>
      </div>

      {error && <p role="alert" className="rounded-md border border-red-400/40 bg-red-950/40 px-3 py-2 text-sm text-red-200">{error}</p>}

      <button type="submit" disabled={loading} className="btn btn-gold w-full text-[0.82rem] uppercase tracking-[0.22em] disabled:opacity-60">
        {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Authorising…</> : `Authorise ${total}`}
      </button>

      <div className="rounded-md border border-amber-400/25 bg-amber-400/10 p-3 text-[0.7rem] leading-5 text-amber-100/90">
        <strong className="text-amber-100">Demo gateway — no real charge is made.</strong><br />
        Use <code className="rounded bg-black/30 px-1">4242 4242 4242 4242</code> with any future expiry and CVC to approve; <code className="rounded bg-black/30 px-1">4000 0000 0000 0002</code> to decline. Only the last 4 digits are ever stored.
      </div>
    </form>
  );
}
