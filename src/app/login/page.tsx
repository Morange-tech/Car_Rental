"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/site/auth-shell";
import { Loader2, Eye, EyeOff } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to sign in");
        setLoading(false);
        return;
      }
      const fallback = data.role === "admin" || data.role === "staff" ? "/admin" : "/dashboard";
      const dest = next.startsWith("/") && !next.startsWith("//") ? next : fallback;
      router.push(dest);
      router.refresh();
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" required autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <div className="relative">
          <input
            id="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            className="input pr-11"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
          />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-alabaster/40 hover:text-alabaster">
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <button type="submit" disabled={loading} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em] disabled:opacity-60">
        {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Signing in…</> : "Sign in"}
      </button>
      <div className="flex items-center justify-between text-xs text-alabaster/55">
        <Link href="/forgot-password" className="hover:text-champagne">Forgotten your password?</Link>
        <Link href="/register" className="font-semibold text-alabaster hover:text-champagne">Become a member</Link>
      </div>
      <p className="rounded-md border border-champagne/30 bg-champagne/10 p-3 text-[0.72rem] leading-5 text-alabaster/70">
        <strong className="text-alabaster">Demo accounts</strong><br />
        Member — james.whitmore@example.com · Customer123!<br />
        Administrator — admin@aureliamotors.co.uk · Admin123!
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell eyebrow="Members' entrance" title="Welcome back." imageId={31040128} imageAlt="Black Mercedes-Maybach S-Class detail in the Aurelia showroom" quote="The car is merely the beginning of the experience.">
      <Suspense fallback={<p className="text-sm text-alabaster/50">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
