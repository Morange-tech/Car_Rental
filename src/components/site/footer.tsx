import Link from "next/link";
import { NewsletterForm } from "./newsletter-form";
import { MapPin, Phone, Mail } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-obsidian text-alabaster/80">
      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:py-18">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-semibold tracking-[0.22em] text-alabaster">AURELIA</span>
              <span className="text-[0.6rem] font-semibold uppercase tracking-[0.4em] text-champagne">Motors</span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-6 text-alabaster/65">
              London&apos;s premier private car hire house since 1987 — supercars, grand tourers and ultra-luxury saloons,
              delivered with a white-glove concierge.
            </p>
            <div className="mt-6 space-y-2 text-sm text-alabaster/65">
              <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 shrink-0 text-champagne" aria-hidden="true" /> 12 Berkeley Square, Mayfair, London W1J 6BR</p>
              <p className="flex items-center gap-2"><Phone size={15} className="shrink-0 text-champagne" aria-hidden="true" /> <a href="tel:+442079460000" className="hover:text-alabaster">020 7946 0000</a></p>
              <p className="flex items-center gap-2"><Mail size={15} className="shrink-0 text-champagne" aria-hidden="true" /> <a href="mailto:concierge@aureliamotors.co.uk" className="hover:text-alabaster">concierge@aureliamotors.co.uk</a></p>
            </div>
          </div>

          <nav aria-label="Company" className="md:col-span-2">
            <p className="label label-dark">Explore</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/fleet" className="hover:text-champagne-2">The Fleet</Link></li>
              <li><Link href="/services" className="hover:text-champagne-2">Services</Link></li>
              <li><Link href="/about" className="hover:text-champagne-2">The House</Link></li>
              <li><Link href="/faq" className="hover:text-champagne-2">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-champagne-2">Contact</Link></li>
            </ul>
          </nav>

          <nav aria-label="Legal" className="md:col-span-2">
            <p className="label label-dark">Legal</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/terms" className="hover:text-champagne-2">Terms &amp; Conditions</Link></li>
              <li><Link href="/privacy" className="hover:text-champagne-2">Privacy Policy</Link></li>
              <li><Link href="/terms#cancellation" className="hover:text-champagne-2">Cancellation Policy</Link></li>
              <li><Link href="/terms#insurance" className="hover:text-champagne-2">Insurance &amp; Excess</Link></li>
            </ul>
          </nav>

          <div className="md:col-span-4">
            <p className="label label-dark">The Aurelia Journal</p>
            <p className="mt-3 text-sm text-alabaster/65">New arrivals, private viewings and curated routes — once a month, never noise.</p>
            <NewsletterForm />
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-steel pt-6 text-xs text-alabaster/45 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Aurelia Motors Ltd. Registered in England &amp; Wales No. 09841237. VAT GB 412 9087 55.</p>
          <p className="flex flex-wrap gap-4">
            <Link href="/terms" className="hover:text-alabaster/80">Terms</Link>
            <Link href="/privacy" className="hover:text-alabaster/80">Privacy</Link>
            <span>ICO Registration ZA000123</span>
            <span>FCA FRN 847210</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
