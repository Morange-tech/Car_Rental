"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, Ban, CheckCheck, Trash2, ThumbsUp, EyeOff } from "lucide-react";
import { ConfirmDialog } from "./confirm-dialog";

function useAction() {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  /** Fire-and-refresh action; returns false and throws nothing (inline usage). */
  const run = async (key: string, endpoint: string, method: string, body?: unknown) => {
    setLoading(key);
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      router.refresh();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    } finally {
      setLoading(null);
    }
  };

  /** Same contract but surfaces errors to the confirmation dialog. */
  const runStrict = async (key: string, endpoint: string, method: string, body?: unknown) => {
    setLoading(key);
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      router.refresh();
    } finally {
      setLoading(null);
    }
  };

  return { run, runStrict, loading };
}

const btn = "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] transition-colors disabled:opacity-50";

export function AdminBookingActions({ bookingId, status, reference }: { bookingId: string; status: string; reference?: string }) {
  const { run, runStrict, loading } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status === "pending_payment" && (
        <button className={`${btn} border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`} disabled={!!loading} onClick={() => run("confirm", `/api/admin/bookings/${bookingId}`, "PATCH", { action: "confirm" })}>
          {loading === "confirm" ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />} Confirm
        </button>
      )}
      {["confirmed", "active"].includes(status) && (
        <button className={`${btn} border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20`} disabled={!!loading} onClick={() => run("complete", `/api/admin/bookings/${bookingId}`, "PATCH", { action: "complete" })}>
          {loading === "complete" ? <Loader2 size={12} className="animate-spin" /> : <CheckCheck size={12} />} Complete
        </button>
      )}
      {["pending_payment", "confirmed", "active"].includes(status) && (
        <ConfirmDialog
          trigger={
            <button className={`${btn} border-red-400/35 bg-red-500/10 text-red-300 hover:bg-red-500/20`} disabled={!!loading}>
              {loading === "cancel" ? <Loader2 size={12} className="animate-spin" /> : <Ban size={12} />} Cancel
            </button>
          }
          title={`Cancel booking ${reference ?? ""}?`}
          description="The customer is notified immediately and any captured payment is refunded according to the cancellation policy (100% ≥72h, 50% ≥24h, otherwise retained). This cannot be undone."
          confirmLabel="Cancel booking"
          onConfirm={() => runStrict("cancel", `/api/admin/bookings/${bookingId}`, "PATCH", { action: "cancel" })}
        />
      )}
    </div>
  );
}

export function AdminReviewActions({ reviewId, approved }: { reviewId: string; approved: boolean }) {
  const { run, runStrict, loading } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!approved ? (
        <button className={`${btn} border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`} disabled={!!loading} onClick={() => run("approve", `/api/admin/reviews/${reviewId}`, "PATCH", { action: "approve" })}>
          {loading === "approve" ? <Loader2 size={12} className="animate-spin" /> : <ThumbsUp size={12} />} Approve
        </button>
      ) : (
        <button className={`${btn} border-steel bg-steel text-titanium hover:text-alabaster`} disabled={!!loading} onClick={() => run("unapprove", `/api/admin/reviews/${reviewId}`, "PATCH", { action: "unapprove" })}>
          {loading === "unapprove" ? <Loader2 size={12} className="animate-spin" /> : <EyeOff size={12} />} Unpublish
        </button>
      )}
      <ConfirmDialog
        trigger={
          <button className={`${btn} border-red-400/35 bg-red-500/10 text-red-300 hover:bg-red-500/20`} disabled={!!loading}>
            {loading === "delete" ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Delete
          </button>
        }
        title="Delete this review?"
        description="The review is permanently removed and cannot be restored. The action is written to the audit log."
        confirmLabel="Delete review"
        onConfirm={() => runStrict("delete", `/api/admin/reviews/${reviewId}`, "PATCH", { action: "delete" })}
      />
    </div>
  );
}

export function AdminToggle({
  endpoint,
  active,
  onLabel,
  offLabel,
}: {
  endpoint: string;
  active: boolean;
  onLabel: string;
  offLabel: string;
}) {
  const { run, loading } = useAction();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        role="switch"
        aria-checked={active}
        disabled={!!loading}
        onClick={async () => {
          const ok = await run("toggle", endpoint, "PATCH", { active: !active });
          setError(ok ? null : "Save failed — try again");
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${active ? "bg-pine" : "bg-steel"}`}
        aria-label={active ? offLabel : onLabel}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-alabaster shadow transition-transform ${active ? "translate-x-6" : "translate-x-1"}`} />
      </button>
      <span className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">{active ? onLabel : offLabel}</span>
      {error && <span className="text-[0.65rem] text-red-300">{error}</span>}
    </span>
  );
}

/** Vehicle-specific toggle — flips a single boolean field on PATCH. */
export function AdminVehicleToggle({
  vehicleId,
  field,
  value,
  onLabel,
  offLabel,
}: {
  vehicleId: string;
  field: "featured" | "available";
  value: boolean;
  onLabel: string;
  offLabel: string;
}) {
  const { run } = useAction();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        role="switch"
        aria-checked={value}
        onClick={async () => {
          const ok = await run("toggle", `/api/admin/vehicles/${vehicleId}`, "PATCH", { [field]: !value });
          setError(ok ? null : "Save failed — try again");
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${value ? "bg-pine" : "bg-steel"}`}
        aria-label={`${field}: ${value ? onLabel : offLabel}`}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-alabaster shadow transition-transform ${value ? "translate-x-6" : "translate-x-1"}`} />
      </button>
      <span className="text-[0.58rem] uppercase tracking-[0.18em] text-titanium">{value ? onLabel : offLabel}</span>
      {error && <span className="text-[0.65rem] text-red-300">{error}</span>}
    </span>
  );
}

/** Vehicle deletion — administrator only, confirmation dialog required. */
export function AdminDeleteVehicle({ vehicleId }: { vehicleId: string }) {
  const { runStrict, loading } = useAction();
  return (
    <ConfirmDialog
      trigger={
        <button className={`${btn} border-red-400/35 bg-red-500/10 text-red-300 hover:bg-red-500/20`} disabled={!!loading}>
          <Trash2 size={12} /> Delete
        </button>
      }
      title="Delete this vehicle?"
      description="Vehicles with booking history cannot be deleted — mark them unavailable instead. This action is permanent and audit-logged."
      confirmLabel="Delete vehicle"
      onConfirm={() => runStrict("delete", `/api/admin/vehicles/${vehicleId}`, "DELETE")}
    />
  );
}
