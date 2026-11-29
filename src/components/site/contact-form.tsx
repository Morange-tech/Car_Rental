"use client";

import { useState, type FormEvent } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";

const SUBJECTS = ["Reservation enquiry", "Chauffeur service", "Corporate account", "Press & partnerships", "Something else"];

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: SUBJECTS[0], message: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not send your message");
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-pine/30 bg-pine/10 p-8 text-center">
        <CheckCircle2 size={30} className="mx-auto text-pine" aria-hidden="true" />
        <p className="mt-3 font-display text-2xl text-alabaster">Received, with pleasure.</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-alabaster/60">A member of the concierge team will reply within the hour, 07:00–23:00.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card-line grid gap-4 p-6 sm:grid-cols-2">
      <div><label htmlFor="name" className="label">Your name</label><input id="name" required className="input" value={form.name} onChange={set("name")} placeholder="James Whitmore" /></div>
      <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" required className="input" value={form.email} onChange={set("email")} placeholder="you@example.com" /></div>
      <div className="sm:col-span-2"><label htmlFor="subject" className="label">Subject</label>
        <select id="subject" className="input" value={form.subject} onChange={set("subject")}>
          {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="sm:col-span-2"><label htmlFor="message" className="label">Message</label><textarea id="message" required minLength={10} className="input min-h-32" value={form.message} onChange={set("message")} placeholder="Dates, occasions, preferences — the more the better." /></div>
      {error && <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300 sm:col-span-2">{error}</p>}
      <button type="submit" disabled={loading} className="btn btn-primary sm:col-span-2 !py-3.5 text-[0.78rem] uppercase tracking-[0.22em] disabled:opacity-60">
        {loading ? <><Loader2 size={16} className="animate-spin" aria-hidden="true" /> Sending…</> : "Send to the concierge"}
      </button>
    </form>
  );
}
