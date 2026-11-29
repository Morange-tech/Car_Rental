"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Confirmation dialog for destructive administrative actions.
 * Renders the provided trigger, intercepts the click and requires an
 * explicit second confirmation before `onConfirm` runs.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  onConfirm,
  danger = true,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void> | void;
  danger?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setLoading(true);
    setError(null);
    try {
      await onConfirm();
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <span onClick={() => setOpen(true)} className="contents">
        {trigger}
      </span>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-obsidian/80 p-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={() => !loading && setOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="glass w-full max-w-md rounded-xl p-6 shadow-[var(--shadow-lift)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", danger ? "bg-red-500/12 text-red-300" : "bg-champagne/12 text-champagne")}>
                  <AlertTriangle size={19} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                  aria-label="Close dialog"
                  className="text-titanium transition-colors hover:text-alabaster"
                >
                  <X size={18} />
                </button>
              </div>
              <h2 className="mt-4 font-display text-xl text-alabaster">{title}</h2>
              {description && <p className="mt-2 text-sm leading-6 text-titanium">{description}</p>}
              {error && <p role="alert" className="mt-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                  className="btn btn-ghost !px-4 !py-2.5 text-[0.7rem] uppercase tracking-[0.18em]"
                >
                  Keep
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  disabled={loading}
                  className={cn(
                    "btn !px-5 !py-2.5 text-[0.7rem] uppercase tracking-[0.18em] disabled:opacity-60",
                    danger ? "!border-red-600 !bg-red-600 text-white hover:!bg-red-500" : "btn-primary"
                  )}
                >
                  {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                  {confirmLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
