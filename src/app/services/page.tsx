import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Car, UserCheck, Building2, Plane, Gem, CalendarRange } from "lucide-react";

export const metadata: Metadata = {
  title: "Services — Chauffeur, Corporate & Private Viewings",
  description: "Chauffeur service, corporate accounts, airport delivery, wedding cars and private viewings — Aurelia Motors elevates every journey.",
};

const services = [
  { icon: UserCheck, title: "Chauffeur service", body: "Professional, NDA-trained drivers in suit or discreet casual. Saloons, Maybachs and Range Rovers, hourly or day hire, airport or tour.", note: "From £65 / day" },
  { icon: Car, title: "Self-drive rental", body: "The complete fleet, delivered fuelled, charged and concours-detailed to your door — keys in hand, briefing complete, roads ahead.", note: "3 hours to 3 months" },
  { icon: Plane, title: "Airport pickup", body: "Flight-tracked collections, Meet & Greet at arrivals, chilled towels and Wi-Fi — your car waits even when your aircraft does not.", note: "LHR · LGW · LCY · STN" },
  { icon: Building2, title: "Corporate rental", body: "Monthly invoicing, pooled allocations, priority availability and a named account manager for boards, travel desks and PAs.", note: "Net-30 terms" },
  { icon: CalendarRange, title: "Long-term rental", body: "Seasonal and annual programmes with fixed rates, scheduled servicing and a swap allowance for film units, relocations and extended stays.", note: "1–12 months" },
  { icon: Gem, title: "Special occasions", body: "Vintage DB5s and grand-tourer pairings with ribbon, bows and driver in white gloves. Weddings, premieres and anniversaries.", note: "Book 6–12 months ahead" },
];

export default function ServicesPage() {
  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="relative overflow-hidden">
        <Image
          src="https://images.pexels.com/photos/15935705/pexels-photo-15935705.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=600&w=2100"
          alt="BMW interior craftsmanship — the standard of our chauffeur fleet"
          fill
          sizes="100vw"
          className="object-cover object-[50%_30%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/65 to-obsidian/10" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 text-alabaster sm:px-6">
          <p className="eyebrow">Beyond the rental</p>
          <h1 className="mt-2 max-w-xl font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
            Every journey,<br /><span className="italic text-champagne-2">orchestrated.</span>
          </h1>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
        <div className="grid gap-px overflow-hidden rounded-xl border border-steel bg-steel md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="group bg-carbon p-6 transition-colors duration-300 hover:bg-steel">
              <s.icon size={24} strokeWidth={1.4} className="text-champagne" aria-hidden="true" />
              <h2 className="mt-4 font-display text-xl text-alabaster">{s.title}</h2>
              <p className="mt-2 text-[0.88rem] leading-6 text-alabaster/65">{s.body}</p>
              <p className="mt-4 border-t border-steel pt-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-champagne">{s.note}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-5 rounded-xl border border-champagne/40 bg-obsidian p-8 text-center text-alabaster sm:flex-row sm:text-left">
          <div>
            <p className="font-display text-2xl">Prefer to speak to a person?</p>
            <p className="mt-1 text-sm text-alabaster/65">The concierge answers 07:00–23:00. Complex requests deserve a voice, not a form.</p>
          </div>
          <a href="tel:+442079460000" className="btn btn-gold shrink-0 !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">020 7946 0000</a>
        </div>
      </section>
    </div>
  );
}
