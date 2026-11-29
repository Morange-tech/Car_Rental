"use client";

import { use, useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { Loader2, ShieldCheck } from "lucide-react";

export default function ResetPasswordPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("The two passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Reset failed");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Account recovery" title="Choose a new password." imageId={15935705} imageAlt="BMW interior craftsmanship" quote="A fresh key, cut to measure.">
      {done ? (
        <div className="rounded-lg border border-pine/30 bg-pine/10 p-6 text-center">
          <ShieldCheck size={28} className="mx-auto text-pine" aria-hidden="true" />
          <p className="mt-3 font-display text-xl text-alabaster">Password updated</p>
          <p className="mt-1 text-sm text-alabaster/65">All other sessions have been signed out as a precaution.</p>
          <Link href="/login" className="btn btn-primary mt-5 !px-6 !py-2.5 text-[0.75rem] uppercase tracking-[0.2em]">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="password" className="label">New password</label>
            <input id="password" type="password" required minLength={8} autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8+ characters, one capital, one digit" />
          </div>
          <div>
            <label htmlFor="confirm" className="label">Confirm password</label>
            <input id="confirm" type="password" required minLength={8} autoComplete="new-password" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat the password" />
          </div>
          {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em] disabled:opacity-60">
            {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" />Updating…</> : "Update password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
