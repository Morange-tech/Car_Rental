"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, Wand2 } from "lucide-react";

export interface VehicleFormValues {
  id?: string;
  make: string;
  model: string;
  slug: string;
  year: number;
  categoryId: string;
  tagline: string;
  description: string;
  dailyRate: string;
  deposit: string;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  powerBhp: number;
  zeroToSixty: string;
  topSpeed: string;
  imageUrl: string;
  /** Gallery images — one URL per line (image management). */
  gallery: string;
  /** Feature bullets — one per line. */
  features: string;
  location: string;
  featured: boolean;
  available: boolean;
}

const LOCATIONS = ["London — Mayfair Flagship", "London — Canary Wharf", "London — Kensington Gallery"];

export function VehicleForm({
  mode,
  categories,
  initial,
}: {
  mode: "create" | "edit";
  categories: { id: string; name: string }[];
  initial: VehicleFormValues;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof VehicleFormValues>(k: K, v: VehicleFormValues[K]) => setForm((f) => ({ ...f, [k]: v }));
  const slugify = () => {
    const s = `${form.make}-${form.model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    set("slug", s);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const payload = {
      ...form,
      year: Number(form.year),
      seats: Number(form.seats),
      doors: Number(form.doors),
      powerBhp: Number(form.powerBhp),
      dailyRate: Number(form.dailyRate),
      deposit: Number(form.deposit),
      zeroToSixty: form.zeroToSixty === "" ? null : Number(form.zeroToSixty),
      topSpeed: form.topSpeed === "" ? null : Number(form.topSpeed),
      gallery: form.gallery.split("\n").map((s) => s.trim()).filter(Boolean),
      features: form.features.split("\n").map((s) => s.trim()).filter(Boolean),
    };
    try {
      const res = await fetch(mode === "create" ? "/api/admin/vehicles" : `/api/admin/vehicles/${form.id}`, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Save failed");
        setLoading(false);
        return;
      }
      router.push("/admin/vehicles");
      router.refresh();
    } catch {
      setError("Network error — please try again");
      setLoading(false);
    }
  }

  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <form onSubmit={onSubmit} className="card-line grid grid-cols-2 gap-4 p-6 sm:grid-cols-4">
      <div><label className="label" htmlFor="make">Make</label><input id="make" className="input" required value={form.make} onChange={(e) => set("make", e.target.value)} placeholder="Porsche" /></div>
      <div><label className="label" htmlFor="model">Model</label><input id="model" className="input" required value={form.model} onChange={(e) => set("model", e.target.value)} placeholder="911 Carrera 4S" /></div>
      <div className="col-span-2">
        <label className="label" htmlFor="slug">URL slug</label>
        <div className="flex gap-2">
          <input id="slug" className="input font-mono text-xs" required value={form.slug} onChange={(e) => set("slug", e.target.value)} placeholder="porsche-911-carrera-4s" />
          <button type="button" onClick={slugify} className="btn btn-outline !px-3 !py-2" title="Generate from make and model" aria-label="Generate slug"><Wand2 size={14} /></button>
        </div>
      </div>

      <div><label className="label" htmlFor="year">Year</label><input id="year" type="number" className="input" required value={form.year} onChange={(e) => set("year", num(e.target.value))} /></div>
      <div className="col-span-2 sm:col-span-1"><label className="label" htmlFor="category">Class</label>
        <select id="category" className="input" required value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
          <option value="">Select…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div><label className="label" htmlFor="location">Home base</label>
        <select id="location" className="input" required value={form.location} onChange={(e) => set("location", e.target.value)}>
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      <div className="col-span-2 sm:col-span-4"><label className="label" htmlFor="tagline">Tagline</label><input id="tagline" className="input" value={form.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="One line that sells the sizzle" /></div>
      <div className="col-span-2 sm:col-span-4"><label className="label" htmlFor="description">Description</label><textarea id="description" className="input min-h-20" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Provenance, specification, what makes it special…" /></div>

      <div><label className="label" htmlFor="dailyRate">Daily rate £</label><input id="dailyRate" type="number" min="0" step="0.01" className="input" required value={form.dailyRate} onChange={(e) => set("dailyRate", e.target.value)} /></div>
      <div><label className="label" htmlFor="deposit">Deposit £</label><input id="deposit" type="number" min="0" step="0.01" className="input" required value={form.deposit} onChange={(e) => set("deposit", e.target.value)} /></div>
      <div><label className="label" htmlFor="powerBhp">Power (bhp)</label><input id="powerBhp" type="number" min="1" className="input" required value={form.powerBhp} onChange={(e) => set("powerBhp", num(e.target.value))} /></div>
      <div><label className="label" htmlFor="zeroToSixty">0–62 mph (s)</label><input id="zeroToSixty" type="number" step="0.1" min="1" className="input" value={form.zeroToSixty} onChange={(e) => set("zeroToSixty", e.target.value)} placeholder="3.3" /></div>

      <div><label className="label" htmlFor="topSpeed">Top speed (mph)</label><input id="topSpeed" type="number" min="0" className="input" value={form.topSpeed} onChange={(e) => set("topSpeed", e.target.value)} /></div>
      <div><label className="label" htmlFor="transmission">Gearbox</label>
        <select id="transmission" className="input" value={form.transmission} onChange={(e) => set("transmission", e.target.value)}>
          <option>Automatic</option><option>PDK Automatic</option><option>Manual</option>
        </select>
      </div>
      <div><label className="label" htmlFor="fuelType">Energy</label>
        <select id="fuelType" className="input" value={form.fuelType} onChange={(e) => set("fuelType", e.target.value)}>
          <option>Petrol</option><option>Diesel</option><option>Hybrid</option><option>Electric</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="seats">Seats</label><input id="seats" type="number" min="1" max="12" className="input" value={form.seats} onChange={(e) => set("seats", num(e.target.value))} /></div>
        <div><label className="label" htmlFor="doors">Doors</label><input id="doors" type="number" min="1" max="6" className="input" value={form.doors} onChange={(e) => set("doors", num(e.target.value))} /></div>
      </div>

      <div className="col-span-2 sm:col-span-4"><label className="label" htmlFor="imageUrl">Primary image URL</label><input id="imageUrl" type="url" className="input" required value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://…" /></div>

      <div className="col-span-2 sm:col-span-2">
        <label className="label" htmlFor="gallery">Gallery images <span className="normal-case text-titanium">(one URL per line, max 6)</span></label>
        <textarea id="gallery" className="input min-h-20 font-mono text-xs" value={form.gallery} onChange={(e) => set("gallery", e.target.value)} placeholder={"https://…/interior.jpg\nhttps://…/detail.jpg"} />
      </div>
      <div className="col-span-2 sm:col-span-2">
        <label className="label" htmlFor="features">Features <span className="normal-case text-titanium">(one per line, max 10)</span></label>
        <textarea id="features" className="input min-h-20" value={form.features} onChange={(e) => set("features", e.target.value)} placeholder={"Sport Chrono Package\nBurmester surround"} />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-alabaster/75"><input type="checkbox" className="accent-[#D4AF37]" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} /> Featured on homepage</label>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-alabaster/75"><input type="checkbox" className="accent-[#D4AF37]" checked={form.available} onChange={(e) => set("available", e.target.checked)} /> On the road (bookable)</label>

      {error && <p role="alert" className="col-span-2 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-300 sm:col-span-4">{error}</p>}

      <div className="col-span-2 flex items-center gap-3 sm:col-span-4">
        <button type="submit" disabled={loading} className="btn btn-primary !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em] disabled:opacity-60">
          {loading ? <><Loader2 size={15} className="animate-spin" aria-hidden="true" /> Saving…</> : mode === "create" ? "Add to fleet" : "Save changes"}
        </button>
        <Link href="/admin/vehicles" className="btn btn-outline !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">Cancel</Link>
      </div>
    </form>
  );
}
