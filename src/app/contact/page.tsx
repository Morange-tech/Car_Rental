import type { Metadata } from "next";
import Image from "next/image";
import { PhoneCall, Mail, Clock } from "lucide-react";
import { ContactForm } from "@/components/site/contact-form";

export const metadata: Metadata = {
  title: "Contact the Concierge — Aurelia Motors, Mayfair",
  description: "Speak to the Aurelia Motors concierge: reservations, chauffeur hire, corporate accounts and private viewings. 07:00–23:00, every day.",
};

export default function ContactPage() {
  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="relative overflow-hidden border-b border-steel">
        <Image
          src="https://images.pexels.com/photos/11877375/pexels-photo-11877375.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=600&w=2000"
          alt="Black luxury saloon on a country road"
          fill
          sizes="100vw"
          className="object-cover object-[50%_65%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/95 via-obsidian/60 to-obsidian/5" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-5 py-20 text-alabaster sm:px-6">
          <p className="eyebrow">07:00 — 23:00 · every day</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight sm:text-5xl">The concierge<br /><span className="italic text-champagne-2">is listening.</span></h1>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <PhoneCall size={19} className="mt-1 shrink-0 text-champagne" aria-hidden="true" />
              <div>
                <p className="label">Telephone</p>
                <a href="tel:+442079460000" className="text-lg font-medium text-alabaster hover:text-champagne">020 7946 0000</a>
                <p className="text-sm text-alabaster/55">15-minute pick-up, around the clock</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Mail size={19} className="mt-1 shrink-0 text-champagne" aria-hidden="true" />
              <div>
                <p className="label">Email</p>
                <a href="mailto:concierge@aureliamotors.co.uk" className="text-lg font-medium text-alabaster hover:text-champagne">concierge@aureliamotors.co.uk</a>
                <p className="text-sm text-alabaster/55">We reply within the hour, day or night</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Clock size={19} className="mt-1 shrink-0 text-champagne" aria-hidden="true" />
              <div>
                <p className="label">The House</p>
                <p className="text-lg font-medium text-alabaster">12 Berkeley Square, W1J 6BR</p>
                <p className="text-sm text-alabaster/55">Private viewings Mon–Sat, 09:00–19:00 · Sundays by appointment</p>
              </div>
            </div>
          </div>
          <div className="mt-8 overflow-hidden rounded-xl border border-steel">
            <iframe
              title="Aurelia Motors on Google Maps"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-0.1485%2C51.5065%2C-0.1415%2C51.5115&marker=51.5090%2C-0.1450"
              className="h-64 w-full grayscale"
              loading="lazy"
            />
          </div>
        </div>
        <div className="lg:col-span-3">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
