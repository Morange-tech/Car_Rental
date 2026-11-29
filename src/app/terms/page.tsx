import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions — Aurelia Motors",
  description: "The complete terms of hire for Aurelia Motors: eligibility, deposits, insurance, cancellation, liability, conduct and disputes.",
};

const Section = ({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="mt-10 scroll-mt-24">
    <h2 className="font-display text-2xl text-alabaster">{title}</h2>
    <div className="mt-3 space-y-3 text-[0.92rem] leading-7 text-alabaster/72">{children}</div>
  </section>
);

export default function TermsPage() {
  return (
    <article className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <p className="eyebrow">The small print, honestly</p>
        <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-alabaster sm:text-5xl">Terms &amp; Conditions of Hire</h1>
        <p className="mt-2 text-[0.75rem] uppercase tracking-[0.2em] text-alabaster/45">Version 4.2 · Effective 1 March 2026 · Aurelia Motors Ltd</p>

        <Section title="1. Agreement">
          <p>These Terms govern every hire made with Aurelia Motors Ltd (“Aurelia”, “we”, “us”), company number 09841237, registered office 12 Berkeley Square, London W1J 6BR. By reserving a vehicle you form a binding contract on these Terms. The person collecting the vehicle must be the Lead Driver named on the rental agreement.</p>
        </Section>

        <Section title="2. Eligibility">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Lead Driver aged 25+ holding a full UK/EU licence for 24+ months (30+ and 36+ months for supercars and classics respectively).</li>
            <li>No more than 6 penalty points and no undeclared disqualifications in the prior 4 years.</li>
            <li>A DVLA check code or equivalent, presented at handover, valid for 21 days.</li>
          </ul>
        </Section>

        <Section title="3. Deposit & pre-authorisation">
          <p>A refundable pre-authorisation is taken against the payment card at handover. Amounts: £750 executive · £1,500 sports · £2,000–2,500 ultra-luxury and SUV · £5,000 supercars · £10,000 the Miura SV. The hold is released within two working days of satisfactory inspection. Late return, refuelling shortfalls, fines, tolls and damage are chargeable to the card on file.</p>
        </Section>

        <Section id="insurance" title="4. Insurance & excess">
          <p>All hires include fully comprehensive insurance. The standard excess is £1,500 (£2,500 supercars/classics). Optional Zero-Excess at £35 per day reduces the excess to £0. Theft, sidewall tyre damage, underbody damage and loss of the vehicle key are excluded from waiver products and remain the Lead Driver’s liability.</p>
        </Section>

        <Section id="cancellation" title="5. Cancellation & refunds">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>More than 72 hours before pick-up: 100% refunded.</li>
            <li>24–72 hours before pick-up: 50% refunded.</li>
            <li>Within 24 hours: non-refundable.</li>
            <li>Aurelia-initiated cancellation: 100% refunded or full rebooking credit at your election, plus 10% loyalty credit on your next hire.</li>
          </ul>
        </Section>

        <Section title="6. Use of the vehicle">
          <p>The vehicle shall not be used for hire or reward, track days, timed events, rallying, driving tuition, courier work, smoking, towing (without prior written consent), or off-road use beyond permitted gravel. Any of these voids insurance in its entirety and forfeits the deposit.</p>
        </Section>

        <Section title="7. Liability">
          <p>Aurelia accepts no liability for loss of use, missed appointments, indirect or consequential loss beyond a full refund of the hire charge. Statutory rights are unaffected. Maximum aggregate liability is capped at the total hire charge, save for death or personal injury caused by negligence, which is unlimited.</p>
        </Section>

        <Section title="8. Data & privacy">
          <p>We process personal data per the UK GDPR and our <a href="/privacy" className="text-champagne underline">Privacy Policy</a>. GPS telematics records location and driving style for safety and recovery only; it is never shared with third parties except as required by law or insurers following an incident.</p>
        </Section>

        <Section title="9. Disputes & law">
          <p>These Terms are governed by the laws of England and Wales. Disputes shall first be raised with the concierge (concierge@aureliamotors.co.uk, 14 days to respond), then resolved by the courts of England and Wales. This does not affect your statutory rights under the Consumer Rights Act 2015.</p>
        </Section>
        <p className="mt-10 border-t border-steel pt-6 text-[0.72rem] text-alabaster/45">Aurelia Motors Ltd · 12 Berkeley Square, Mayfair, London W1J 6BR · VAT GB 412 9087 55 · ICO ZA000123</p>
      </div>
    </article>
  );
}
