import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

export function AuthShell({
  eyebrow,
  title,
  children,
  imageId,
  imageAlt,
  quote,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  imageId: number;
  imageAlt: string;
  quote: string;
}) {
  return (
    <div className="grid min-h-[100svh] bg-obsidian lg:grid-cols-2">
      {/* Imagery side */}
      <div className="relative hidden overflow-hidden lg:block">
        <Image
          src={`https://images.pexels.com/photos/${imageId}/pexels-photo-${imageId}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=1400&w=1500`}
          alt={imageAlt}
          fill
          priority
          sizes="50vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/45 to-obsidian/10" aria-hidden="true" />
        <div className="absolute inset-0 flex flex-col justify-between p-10">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-semibold tracking-[0.22em] text-alabaster">AURELIA</span>
            <span className="text-[0.6rem] font-semibold uppercase tracking-[0.4em] text-champagne">Motors</span>
          </Link>
          <figure>
            <blockquote className="max-w-md font-display text-2xl italic leading-snug text-alabaster">“{quote}”</blockquote>
            <figcaption className="mt-4 text-[0.7rem] uppercase tracking-[0.25em] text-alabaster/55">12 Berkeley Square · Est. 1987</figcaption>
          </figure>
        </div>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center bg-obsidian px-5 py-16 sm:px-10 lg:py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-8 flex items-baseline gap-2 lg:hidden">
            <span className="font-display text-xl font-semibold tracking-[0.22em] text-alabaster">AURELIA</span>
            <span className="text-[0.55rem] font-semibold uppercase tracking-[0.4em] text-champagne">Motors</span>
          </Link>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-alabaster sm:text-4xl">{title}</h1>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
