import Link from "next/link";
import type { ReactNode } from "react";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Format a numeric/Decimal-like value (string pounds) as GBP. */
export function gbp(value: string | number, opts: { decimals?: number } = {}) {
  const n = typeof value === "string" ? Number(value) : value;
  const decimals = opts.decimals ?? (n % 1 === 0 ? 0 : 2);
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function pence(value: string | number) {
  return Math.round((typeof value === "string" ? Number(value) : value) * 100);
}
export function fromPence(p: number) {
  return (p / 100).toFixed(2);
}

export function fmtDate(d: Date | string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(
    typeof d === "string" ? new Date(d) : d
  );
}
export function fmtDateTime(d: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(typeof d === "string" ? new Date(d) : d);
}

export function bookingReference() {
  const part = () =>
    Array.from({ length: 3 }, () =>
      "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".charAt(Math.floor(Math.random() * 33))
    ).join("");
  return `AUR-${part()}`;
}

export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}•••@${domain}`;
}

export function Stars({ rating, size = 14 }: { rating: number; size?: number }): ReactNode {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const full = rating >= i - 0.25;
        const half = !full && rating >= i - 0.75;
        return (
          <svg
            key={i}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill={full || half ? "#D4AF37" : "none"}
            stroke="#D4AF37"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            {half ? (
              <>
                <path fill="#D4AF37" d="M12 2.5l2.95 6.32 6.93.56-5.3 4.6 1.62 6.8L12 17.4 5.8 20.8l1.62-6.8-5.3-4.6 6.93-.56L12 2.5z" />
                <path d="M12 2.5l2.95 6.32 6.93.56-5.3 4.6 1.62 6.8L12 17.4V2.5z" fillOpacity="0.35" stroke="none" />
              </>
            ) : (
              <path d="M12 2.5l2.95 6.32 6.93.56-5.3 4.6 1.62 6.8L12 17.4 5.8 20.8l1.62-6.8-5.3-4.6 6.93-.56L12 2.5z" />
            )}
          </svg>
        );
      })}
    </span>
  );
}

/* Status pills — contrast-verified against Obsidian/Carbon surfaces */
export const statusStyles: Record<string, string> = {
  pending_payment: "bg-amber-400/12 text-amber-300 border-amber-400/35",
  confirmed: "bg-emerald-400/12 text-emerald-300 border-emerald-400/35",
  active: "bg-sky-400/12 text-sky-300 border-sky-400/35",
  completed: "bg-steel text-titanium border-steel",
  cancelled: "bg-red-400/12 text-red-300 border-red-400/35",
};

export const statusLabel: Record<string, string> = {
  pending_payment: "Awaiting payment",
  confirmed: "Confirmed",
  active: "On the road",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function EmptyState({
  title,
  body,
  ctaHref,
  ctaLabel,
}: {
  title: string;
  body: string;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-steel bg-carbon/60 p-10 text-center">
      <p className="font-display text-xl text-alabaster">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-alabaster/60">{body}</p>
      {ctaHref && ctaLabel ? (
        <Link
          href={ctaHref}
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-champagne bg-obsidian px-5 py-2.5 text-sm font-medium text-alabaster transition hover:bg-carbon"
        >
          {ctaLabel}
        </Link>
      ) : null}
    </div>
  );
}
