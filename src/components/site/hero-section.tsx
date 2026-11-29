"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Phone } from "lucide-react";
import { gsap } from "gsap";
import { PAINTS } from "@/components/three/car-scene";
import { cn } from "@/lib/utils";

type SceneComponent = React.ComponentType<{ paint: string; onCreated?: () => void }>;

function SceneLoading() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4" aria-hidden="true">
      <span className="h-14 w-14 animate-spin rounded-full border border-steel border-t-champagne" />
      <p className="text-[0.65rem] uppercase tracking-[0.35em] text-alabaster/50">Preparing the atelier</p>
    </div>
  );
}

export function HeroSection() {
  const [paint, setPaint] = useState<string>(() => PAINTS[0]?.id ?? "brg");
  const finish = PAINTS.find((p) => p.id === paint) ?? PAINTS[0];
  const [sceneReady, setSceneReady] = useState(false);
  const [Scene, setScene] = useState<SceneComponent | null>(null);
  const scope = useRef<HTMLElement>(null);

  /* Stable callback preventing infinite re-render cycles */
  const handleSceneReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  /* Idle-load the 3D chunk so first paint and CTAs are never blocked */
  useEffect(() => {
    let active = true;
    const load = () => {
      import("@/components/three/car-scene").then((m) => {
        if (active) {
          setScene(() => m.CarScene);
        }
      });
    };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(load, { timeout: 2500 });
      return () => {
        active = false;
        w.cancelIdleCallback?.(id);
      };
    } else {
      const timer = setTimeout(load, 1500);
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }
  }, []);

  /* Cinematic entrance — headline lines, copy, CTAs; disabled for reduced motion */
  useEffect(() => {
    if (!scope.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-eyebrow]", { y: 18, opacity: 0, duration: 0.7 }, 0.1)
        .from("[data-hero-line]", { y: 54, opacity: 0, duration: 1.05, stagger: 0.12 }, 0.18)
        .from("[data-hero-copy]", { y: 26, opacity: 0, duration: 0.85, stagger: 0.1 }, 0.55)
        .from("[data-hero-cta]", { y: 20, opacity: 0, duration: 0.7, stagger: 0.09 }, 0.8)
        .from("[data-hero-meta]", { opacity: 0, duration: 0.9 }, 1.05)
        .from("[data-hero-paint]", { opacity: 0, x: 24, duration: 0.8 }, 1.15);
    }, scope);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={scope} className="grain relative overflow-hidden bg-[#09090b] text-alabaster">
      {/* Ambient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 90% 60% at 70% 35%, rgba(182,154,112,0.14), transparent 55%), radial-gradient(ellipse 70% 55% at 15% 80%, rgba(62,128,102,0.10), transparent 55%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-stretch lg:grid-cols-12 lg:min-h-[100svh]">
        {/* Copy column */}
        <div className="z-10 flex flex-col justify-center px-5 pb-12 pt-28 sm:px-8 sm:pt-32 lg:col-span-5 lg:py-0 lg:pl-10 lg:pr-4">
          <p data-hero-eyebrow className="eyebrow">Est. 1987 · Berkeley Square, London</p>

          <h1 className="mt-5 font-display font-medium leading-[0.95] tracking-tight text-alabaster" style={{ fontSize: "var(--text-hero)" }}>
            <span data-hero-line className="block overflow-hidden">
              <span className="block">DRIVE BEYOND</span>
            </span>
            <span data-hero-line className="block overflow-hidden">
              <span className="block italic text-champagne-2">ORDINARY.</span>
            </span>
          </h1>

          <p data-hero-copy className="mt-6 max-w-md text-[0.98rem] leading-7 text-alabaster/70">
            Discover a new standard of premium mobility. Exceptional vehicles, effortless reservations
            and experiences designed around you.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link data-hero-cta href="/fleet" className="btn btn-gold !px-7 text-[0.78rem] uppercase tracking-[0.22em]">
              Explore our fleet <ChevronRight size={16} aria-hidden="true" />
            </Link>
            <a data-hero-cta href="#booking" className="btn btn-ghost !px-7 text-[0.78rem] uppercase tracking-[0.22em]">
              Discover the experience
            </a>
          </div>

          <div data-hero-meta className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-alabaster/55">
            <span className="flex items-center gap-2">
              <span className="text-champagne" aria-hidden="true">★★★★★</span>
              <span><strong className="text-alabaster">4.9</strong> · 1,280 reviews</span>
            </span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden="true" />
            <span><strong className="text-alabaster">42</strong> master-prepared cars</span>
            <span className="hidden h-3 w-px bg-white/15 sm:block" aria-hidden="true" />
            <span><strong className="text-alabaster">15 min</strong> concierge response</span>
          </div>

          <a data-hero-cta href="tel:+442079460000" className="mt-6 inline-flex w-fit items-center gap-2 text-[0.72rem] uppercase tracking-[0.2em] text-alabaster/45 transition-colors hover:text-champagne-2">
            <Phone size={13} aria-hidden="true" /> 020 7946 0000
          </a>
        </div>

        {/* 3D column */}
        <div className="relative min-h-[46svh] sm:min-h-[54svh] lg:col-span-7 lg:min-h-0">
          <div className={cn("absolute inset-0 transition-opacity duration-1000", sceneReady ? "opacity-100" : "opacity-0")}>
            {Scene ? <Scene paint={paint} onCreated={handleSceneReady} /> : null}
          </div>
          {!sceneReady && <div className="absolute inset-0"><SceneLoading /></div>}

          {/* Floating finish panel */}
          {finish && (
            <div
              data-hero-paint
              className="glass absolute right-5 top-24 hidden max-w-[15rem] rounded-lg p-4 lg:block xl:right-8"
            >
              <p className="text-[0.55rem] font-bold uppercase tracking-[0.3em] text-titanium">Exterior finish</p>
              <p className="mt-1.5 font-display text-lg leading-tight text-alabaster">{finish.label}</p>
              <dl className="mt-3 space-y-1 border-t border-steel pt-2.5 text-[0.62rem] uppercase tracking-[0.14em] text-titanium">
                <div className="flex justify-between"><dt>Metalness</dt><dd className="font-mono text-alabaster/85">{finish.metalness?.toFixed(2)}</dd></div>
                <div className="flex justify-between"><dt>Roughness</dt><dd className="font-mono text-alabaster/85">{finish.roughness?.toFixed(2)}</dd></div>
                <div className="flex justify-between"><dt>Clearcoat</dt><dd className="font-mono text-alabaster/85">{finish.clearcoat?.toFixed(2)}</dd></div>
              </dl>
              <p className="mt-2.5 text-[0.52rem] uppercase tracking-[0.2em] text-titanium/70">MeshPhysicalMaterial · ACES</p>
            </div>
          )}

          {/* Paint selector */}
          <div data-hero-paint className="glass absolute bottom-6 right-5 flex flex-col items-end gap-2.5 rounded-lg px-4 py-3 sm:bottom-10 sm:right-8">
            <p className="text-[0.55rem] font-bold uppercase tracking-[0.3em] text-titanium">Paint system</p>
            <div className="flex items-center gap-2" role="group" aria-label="Choose paint finish">
              {PAINTS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPaint(p.id)}
                  aria-pressed={paint === p.id}
                  aria-label={p.label}
                  title={p.label}
                  className={cn(
                    "h-6 w-6 rounded-full border transition-all duration-300 sm:h-7 sm:w-7",
                    paint === p.id
                      ? "scale-110 border-champagne shadow-[0_0_0_2px_rgba(212,175,55,0.35)]"
                      : "border-steel hover:border-copper"
                  )}
                  style={{ background: p.color }}
                />
              ))}
            </div>
            {finish && (
              <p className="max-w-[13rem] text-right text-[0.62rem] font-medium leading-tight tracking-wide text-champagne-2">
                {finish.label}
              </p>
            )}
          </div>

          <p className="pointer-events-none absolute bottom-6 left-5 hidden text-[0.6rem] uppercase tracking-[0.3em] text-alabaster/35 sm:bottom-10 sm:left-8 md:block">
            Drag to orbit · GT — Aurelia Atelier
          </p>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-0 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 pb-4 lg:flex" aria-hidden="true">
        <span className="text-[0.55rem] uppercase tracking-[0.4em] text-alabaster/35">Scroll</span>
        <span className="h-9 w-px bg-gradient-to-b from-champagne/70 to-transparent" />
      </div>
    </section>
  );
}