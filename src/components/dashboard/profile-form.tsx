"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

export function ProfileForm({
  initial,
}: {
  initial: { firstName: string; lastName: string; phone: string; licenseNumber: string; email: string };
}) {
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName: form.firstName, lastName: form.lastName, phone: form.phone, licenseNumber: form.licenseNumber }),
      });
      const data = await res.json();
      setMessage(res.ok ? { ok: true, text: "Profile updated." } : { ok: false, text: data.error ?? "Update failed" });
    } catch {
      setMessage({ ok: false, text: "Network error — please try again" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card-line max-w-2xl space-y-4 p-6">
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="firstName" className="label">First name</label><input id="firstName" className="input" value={form.firstName} onChange={set("firstName")} required /></div>
        <div><label htmlFor="lastName" className="label">Last name</label><input id="lastName" className="input" value={form.lastName} onChange={set("lastName")} required /></div>
      </div>
      <div>
        <label htmlFor="email" className="label">Email <span className="normal-case text-alabaster/35">(managed by the concierge)</span></label>
        <input id="email" className="input cursor-not-allowed bg-carbon/50 text-alabaster/50" value={form.email} disabled />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="phone" className="label">Mobile</label><input id="phone" type="tel" className="input" value={form.phone} onChange={set("phone")} /></div>
        <div><label htmlFor="license" className="label">Licence number</label><input id="license" className="input" value={form.licenseNumber} onChange={set("licenseNumber")} /></div>
      </div>
      {message && <p role="status" className={`text-sm ${message.ok ? "text-pine" : "text-red-300"}`}>{message.text}</p>}
      <button type="submit" disabled={loading} className="btn btn-primary !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em] disabled:opacity-60">
        {loading ? <><Loader2 size={15} className="animate-spin" aria-hidden="true" />Saving…</> : "Save changes"}
      </button>
    </form>
  );
}
