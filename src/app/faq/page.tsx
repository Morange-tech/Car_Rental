import type { Metadata } from "next";
import Link from "next/link";
import { FaqAccordion } from "@/components/site/faq-accordion";

export const metadata: Metadata = {
  title: "FAQ — Membership, Insurance, Cancellation & Deposits",
  description: "Everything about hiring with Aurelia Motors: driving requirements, deposits, insurance excess, cancellation policy, delivery and classic cars.",
};

const items = [
  { q: "Who may drive an Aurelia Motors car?", a: "Members aged 25+ holding a full UK or EU licence for at least two years. For our supercars and classics the minimum is 30 with three clean years, plus a brief familiarisation drive with our duty curator. Overseas licences are welcome with passport and DVLA check code." },
  { q: "How does the deposit work?", a: "A refundable pre-authorisation is taken at handover — from £750 for executive cars to £10,000 for the Miura. It is released within two working days of a satisfactory post-hire inspection. You are never charged the deposit, only authorised against it." },
  { q: "What insurance is included?", a: "Comprehensive cover with a standard excess of £1,500 (£2,500 for supercars and classics). Zero-excess cover is available per day for £35, and abolishes the excess entirely. Named additional drivers are fully covered at £18 per day." },
  { q: "What is your cancellation policy?", a: "Free cancellation until 72 hours before pick-up. Between 72 and 24 hours, 50% is refunded. Within 24 hours the booking is non-refundable. Staff-initiated cancellations always carry a full refund and a courtesy call." },
  { q: "Do you deliver and collect?", a: "Yes — free within Zone 1, £60 across Greater London, and quoted city-to-city. Airport delivery with flight tracking is complimentary for hires over three days." },
  { q: "Can I take a classic out of London?", a: "Enthusiastically. Full documentation, a tour folio and a 24/7 curator helpline accompany every classic. Mileage beyond 250 per day is quoted per mile — our classics deserve unhurried roads." },
  { q: "What if the car breaks down?", a: "Every vehicle carries comprehensive roadside cover and — more importantly — a 15-minute concierge response. Where possible we deliver a replacement within the hour, anywhere in our three London zones." },
  { q: "Are business accounts available?", a: "Absolutely. Net-30 invoicing, pooled mileage, priority allocation and a named account manager. Write to accounts@aureliamotors.co.uk or ask the concierge for the corporate folio." },
];

export default function FaqPage() {
  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="border-b border-steel bg-obsidian text-alabaster">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6">
          <p className="eyebrow">Questions & answers</p>
          <h1 className="mt-2 font-display text-4xl font-medium tracking-tight sm:text-5xl">Asked <span className="italic text-champagne-2">beautifully.</span></h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-alabaster/65">Everything our members ask before their first hire. For anything else, the concierge is a phone call away.</p>
        </div>
      </div>
      <div className="mx-auto max-w-4xl px-5 py-12 sm:px-6">
        <FaqAccordion items={items} />
        <p className="mt-8 text-center text-sm text-alabaster/55">
          Still curious? <Link href="/contact" className="font-semibold text-champagne hover:underline">Write to the concierge</Link> — or call <a href="tel:+442079460000" className="font-semibold text-champagne hover:underline">020 7946 0000</a>.
        </p>
      </div>
    </div>
  );
}
