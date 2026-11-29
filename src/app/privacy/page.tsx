import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Aurelia Motors",
  description: "What data Aurelia Motors holds about you, why, for how long, and the rights you have under UK GDPR.",
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-8">
    <h2 className="font-display text-xl text-alabaster">{title}</h2>
    <div className="mt-2 space-y-2 text-[0.92rem] leading-7 text-alabaster/72">{children}</div>
  </section>
);

export default function PrivacyPage() {
  return (
    <article className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-6">
        <p className="eyebrow">UK GDPR · Transparency</p>
        <h1 className="mt-2 font-display text-4xl font-medium tracking-tight text-alabaster sm:text-5xl">Privacy Policy</h1>
        <p className="mt-2 text-[0.75rem] uppercase tracking-[0.2em] text-alabaster/45">Version 3.1 · Effective 1 March 2026 · Controller: Aurelia Motors Ltd</p>

        <Section title="What we collect">
          <p><strong>Identity & contact:</strong> name, email, phone, licence number (for hire validation), billing address. <strong>Transaction:</strong> booking dates, vehicle, payment card last-4 only, invoices. <strong>Telematics:</strong> approximate location, harsh-event flags. <strong>Usage:</strong> site analytics in aggregate only — we do not run advertising pixels.</p>
        </Section>
        <Section title="Why (lawful bases)">
          <p>Contract (art. 6(1)(b)) — to fulfil your hire. Legal obligation (6(1)(c)) — DVLA licence verification, HMRC records. Legitimate interests (6(1)(f)) — vehicle recovery, fraud prevention, service improvement. Consent (6(1)(a)) — the Journal newsletter, withdrawable in one click.</p>
        </Section>
        <Section title="What we never do">
          <p>We never sell personal data. We never share it with advertisers. Telematics is used exclusively for safety, recovery and dispute resolution — never for marketing profiling. Card numbers are processed by our PCI-DSS gateway; we store only the last four digits.</p>
        </Section>
        <Section title="Retention">
          <p>Booking and invoice records: 7 years (HMRC). Licence check codes: 21 days. Telematics: 24 months. Marketing preferences: until withdrawal. Audit logs: 36 months, then cryptographic erasure.</p>
        </Section>
        <Section title="Your rights">
          <p>Access, rectification, erasure, portability, restriction, objection, and the right to lodge a complaint with the ICO (ico.org.uk). Write to <a href="mailto:privacy@aureliamotors.co.uk" className="text-champagne underline">privacy@aureliamotors.co.uk</a> — we respond within 30 calendar days, usually within 72 hours.</p>
        </Section>
        <Section title="Security">
          <p>Passwords hashed with bcrypt (cost 12). Sessions are random 256-bit tokens stored server-side, httpOnly, SameSite=Lax. All traffic over TLS 1.3 in production. Access to personal data is role-based and every administrative action is audit-logged.</p>
        </Section>
        <p className="mt-10 border-t border-steel pt-6 text-[0.72rem] text-alabaster/45">Data Protection Officer: privacy@aureliamotors.co.uk · ICO ZA000123 · Aurelia Motors Ltd, 12 Berkeley Square, W1J 6BR</p>
      </div>
    </article>
  );
}
