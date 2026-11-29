"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/site/auth-shell";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", licenseNumber: "", password: "" });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, acceptTerms }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Membership" title="Join the House." imageId={20484408} imageAlt="White Mercedes-AMG GT presented in the Aurelia showroom" quote="Every member receives the same standard we set for ourselves.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="firstName" className="label">First name</label><input id="firstName" required className="input" autoComplete="given-name" value={form.firstName} onChange={set("firstName")} /></div>
          <div><label htmlFor="lastName" className="label">Last name</label><input id="lastName" required className="input" autoComplete="family-name" value={form.lastName} onChange={set("lastName")} /></div>
        </div>
        <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" required className="input" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set("email")} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="phone" className="label">Mobile <span className="normal-case text-alabaster/35">(optional)</span></label><input id="phone" type="tel" className="input" autoComplete="tel" placeholder="+44 7700 900000" value={form.phone} onChange={set("phone")} /></div>
          <div><label htmlFor="license" className="label">Licence no. <span className="normal-case text-alabaster/35">(optional)</span></label><input id="license" className="input" autoComplete="off" value={form.licenseNumber} onChange={set("licenseNumber")} /></div>
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <input id="password" type="password" required minLength={8} className="input" autoComplete="new-password" placeholder="8+ characters, one capital, one digit" value={form.password} onChange={set("password")} />
        </div>
        <label htmlFor="terms" className="flex cursor-pointer items-start gap-2 text-[0.8rem] leading-5 text-alabaster/65">
          <input id="terms" type="checkbox" required checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 accent-[#D4AF37]" />
          <span>I accept the <Link href="/terms" className="font-semibold text-alabaster underline underline-offset-2">Terms &amp; Conditions</Link> and the <Link href="/privacy" className="font-semibold text-alabaster underline underline-offset-2">Privacy Policy</Link>, and confirm I hold a full, valid driving licence.</span>
        </label>
        {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className="btn btn-primary w-full text-[0.8rem] uppercase tracking-[0.22em] disabled:opacity-60">
          {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Creating your membership…</> : "Create my membership"}
        </button>
        <p className="text-center text-xs text-alabaster/55">Already a member? <Link href="/login" className="font-semibold text-alabaster hover:text-champagne">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
