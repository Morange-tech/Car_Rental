import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "The House — Aurelia Motors, est. 1987",
  description: "Three generations, one standard: the finest private car hire in London since 1987. Discover the House, its people and its standards.",
};

const timeline = [
  { year: "1987", event: "First showroom opens in Berkeley Square with six hand-built grand tourers." },
  { year: "2003", event: "Aurelia becomes the UK's first carbon-neutral rental house — every mile offset." },
  { year: "2011", event: "The Kensington Gallery opens for classic and collector motorcars." },
  { year: "2019", event: "Chauffeur division re-launched with ex-Rolls-Royce and Maybach trained drivers." },
  { year: "2026", event: "42 cars, 3 members' lounges and one unwavering standard." },
];

export default function AboutPage() {
  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      {/* Hero */}
      <div className="relative h-[52svh] min-h-80 overflow-hidden">
        <Image
          src="https://images.pexels.com/photos/18029642/pexels-photo-18029642.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=900&w=2100"
          alt="Row of BMW 7 Series outside the Aurelia showroom"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_58%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-obsidian/90 via-obsidian/50 to-obsidian/5" aria-hidden="true" />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-12 text-alabaster sm:px-6">
          <p className="eyebrow">Est. 1987 · Berkeley Square</p>
          <h1 className="mt-2 max-w-2xl font-display text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
            A small house,<br /><span className="italic text-champagne-2">an obsessive standard.</span>
          </h1>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-6 lg:py-18">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-display text-2xl italic leading-snug text-alabaster/85">
              “We are not in the business of renting cars. We are in the business of lending our finest possessions — briefly, lovingly, and entirely without compromise.”
            </p>
            <div className="mt-8 space-y-5 text-[0.95rem] leading-7 text-alabaster/75">
              <p>
                Aurelia Motors was founded by brothers Daniel and Marcus Aurelia with six grand tourers and a single rule:
                every car leaves prepared as if for the owner, and every member is treated as family who cannot be trusted
                with nothing but the best.
              </p>
              <p>
                Thirty-eight years later the fleet has grown to forty-two machines — from a numbers-matching 1965 DB5 Vantage
                to the latest Maybach Pullman — but the rule remains. Each vehicle is inspected over 214 checkpoints, detailed
                by hand, fuelled, and delivered with a personal briefing. Every booking is handled by a named concierge, never
                a call centre.
              </p>
              <p>
                Today Aurelia is London&apos;s quietest luxury: the choice of private banks, embassies, film studios and a quiet
                coterie of collectors. Discretion is not a policy here — it is a habit, rehearsed daily since 1987.
              </p>
            </div>
            <Link href="/fleet" className="btn btn-primary mt-8 !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">Experience the fleet</Link>
          </div>

          <div className="lg:col-span-4 lg:col-start-9">
            <p className="label">The timeline</p>
            <ol className="mt-4 space-y-5 border-l border-steel pl-6">
              {timeline.map((t) => (
                <li key={t.year} className="relative">
                  <span className="absolute -left-[1.86rem] top-1.5 h-2.5 w-2.5 rounded-full border border-champagne bg-obsidian" aria-hidden="true" />
                  <p className="font-display text-lg text-champagne">{t.year}</p>
                  <p className="mt-0.5 text-[0.85rem] leading-6 text-alabaster/65">{t.event}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
