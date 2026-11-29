"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AuthShell } from "@/components/site/auth-shell";
import { Loader2, MailCheck, Terminal } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Account recovery" title="Reset your password." imageId={26691305} imageAlt="Mercedes S-Class cabin trim in the Aurelia showroom" quote="Access restored, discreetly and without ceremony.">
      {result ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-pine/30 bg-pine/10 p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-pine"><MailCheck size={18} aria-hidden="true" /> Request received</p>
            <p className="mt-1.5 text-sm text-alabaster/70">{result.message}</p>
          </div>
          {result.devResetUrl && (
            <div className="rounded-lg border border-amber-400/50 bg-amber-500/10 p-5">
              <p className="flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-[0.18em] text-amber-200">
                <Terminal size={14} aria-hidden="true" /> Development delivery
              </p>
              <p className="mt-1.5 text-[0.78rem] leading-5 text-amber-200/90">
                No SMTP relay is configured in this environment, so instead of emailing, the reset link is returned directly. In production this link is delivered by email and never exposed.
              </p>
              <a href={result.devResetUrl} className="mt-3 block break-all rounded-md border border-amber-400/40 bg-carbon px-3 py-2 font-mono text-[0.72rem] text-amber-200 hover:border-amber-500">
                {result.devResetUrl}
              </a>
            </div>
          )}
          <Link href="/login" className="btn btn-outline !px-5 !py-2.5 text-[0.72rem] uppercase tracking-[0.2em]">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <p className="text-sm leading-6 text-alabaster/60">Enter the email address attached to your membership and we will issue a 30-minute reset link.</p>
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" required className="input" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em] disabled:opacity-60">
            {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Issuing link…</> : "Issue reset link"}
          </button>
          <p className="text-center text-xs text-alabaster/55">Remembered it? <Link href="/login" className="font-semibold text-alabaster hover:text-champagne">Sign in</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
