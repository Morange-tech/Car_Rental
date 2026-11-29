"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, XCircle } from "lucide-react";

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function cancel() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Cancellation failed");
      setDone(
        data.refundPercent > 0
          ? `Cancelled — a £${data.refundedAmount} refund (${data.refundPercent}%) is on its way to your card.`
          : "Cancelled — per the policy, no refund applies within 24h of pick-up."
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (done) return <p role="status" className="rounded-md border border-pine/30 bg-pine/10 px-4 py-3 text-sm text-pine">{done}</p>;

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="btn btn-outline !border-red-500/40 !text-red-300 hover:!border-red-500 hover:!text-red-300 !px-4 !py-2.5 text-[0.72rem] uppercase tracking-[0.18em]">
        <XCircle size={15} aria-hidden="true" /> Cancel booking
      </button>
    );

  return (
    <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4">
      <p className="text-sm font-semibold text-red-200">Cancel this reservation?</p>
      <p className="mt-1 text-[0.78rem] leading-5 text-red-300/80">
        More than 72h before pick-up: 100% refund · 24–72h: 50% refund · within 24h: non-refundable.
      </p>
      <label htmlFor="cancel-reason" className="label mt-3">Reason <span className="normal-case text-alabaster/35">(optional)</span></label>
      <input id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={240} className="input" placeholder="Plans changed…" />
      {error && <p role="alert" className="mt-2 text-[0.8rem] text-red-300">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button onClick={cancel} disabled={loading} className="btn !bg-red-600 !border-red-700 text-alabaster !px-4 !py-2.5 text-[0.7rem] uppercase tracking-[0.18em] hover:!bg-red-800 disabled:opacity-60">
          {loading ? <><Loader2 size={14} className="animate-spin" aria-hidden="true" />Cancelling…</> : "Confirm cancellation"}
        </button>
        <button onClick={() => setOpen(false)} className="btn btn-outline !px-4 !py-2.5 text-[0.7rem] uppercase tracking-[0.18em]">Keep booking</button>
      </div>
    </div>
  );
}
