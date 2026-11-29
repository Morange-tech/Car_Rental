"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function ReviewForm({ vehicleId, isAuthed, loginNext }: { vehicleId: string; isAuthed: boolean; loginNext: string }) {
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  if (!isAuthed) {
    return (
      <p className="mt-6 rounded-lg border border-dashed border-steel bg-carbon/40 p-4 text-sm text-alabaster/60">
        driven with us? <Link href={`/login?next=${encodeURIComponent(loginNext)}`} className="font-semibold text-champagne hover:underline">Sign in</Link> to leave your review.
      </p>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId, rating, title, body }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not submit review");
      setMessage({ kind: "ok", text: "Thank you — your review will appear once our editors approve it." });
      setTitle("");
      setBody("");
      setRating(5);
    } catch (err) {
      setMessage({ kind: "err", text: err instanceof Error ? err.message : "Something went wrong" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 rounded-lg border border-steel bg-carbon p-5">
      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-alabaster/55">Leave your review</p>
      <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={rating === i}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(i)}
            className="p-1"
          >
            <Star size={22} strokeWidth={1.4} className={cn("transition-colors", (hover || rating) >= i ? "fill-champagne text-champagne" : "text-alabaster/25")} />
          </button>
        ))}
      </div>
      <label htmlFor="review-title" className="label mt-3">Headline</label>
      <input id="review-title" className="input" required maxLength={90} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Faultless from handover to return" />
      <label htmlFor="review-body" className="label mt-3">Your experience</label>
      <textarea id="review-body" className="input min-h-20" required maxLength={800} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tell the next driver what mattered…" />
      {message && (
        <p role="status" className={cn("mt-3 text-[0.8rem]", message.kind === "ok" ? "text-pine" : "text-red-300")}>{message.text}</p>
      )}
      <button type="submit" disabled={submitting} className="btn btn-primary mt-4 !px-5 !py-2.5 text-[0.72rem] uppercase tracking-[0.2em] disabled:opacity-60">
        {submitting ? <><Loader2 size={14} className="animate-spin" aria-hidden="true" /> Submitting…</> : "Submit review"}
      </button>
    </form>
  );
}
