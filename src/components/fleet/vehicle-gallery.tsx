"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Vehicle gallery: one large responsive image + lazy thumbnails.
 * First image loads eagerly (LCP), the rest only when requested.
 */
export function VehicleGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const list = images.length > 0 ? images : ["/placeholder.jpg"];
  const current = list[index];

  const go = (delta: number) => setIndex((i) => (i + delta + list.length) % list.length);

  return (
    <div>
      <div className="group relative overflow-hidden rounded-xl border border-steel bg-carbon">
        <Image
          src={current}
          alt={`${alt} — image ${index + 1} of ${list.length}`}
          width={1800}
          height={1125}
          priority={index === 0}
          sizes="(max-width: 1024px) 100vw, 58vw"
          className="aspect-[16/10] w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/40 via-transparent to-transparent" aria-hidden="true" />

        {list.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-obsidian/55 text-alabaster opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-obsidian/55 text-alabaster opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronRight size={18} />
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setLightbox(true)}
          aria-label="Enlarge image"
          className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-obsidian/55 text-alabaster backdrop-blur-sm transition-colors hover:bg-obsidian/80"
        >
          <Maximize2 size={15} />
        </button>
        <span className="absolute bottom-3 left-3 rounded-sm bg-obsidian/60 px-2 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-alabaster backdrop-blur-sm">
          {index + 1} / {list.length}
        </span>
      </div>

      {list.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={cn(
                "relative h-16 w-28 shrink-0 overflow-hidden rounded-md border-2 transition-all duration-300",
                i === index ? "border-champagne opacity-100" : "border-transparent opacity-55 hover:opacity-90"
              )}
            >
              <Image src={src} alt="" fill sizes="120px" className="object-cover" loading={i === 0 ? "eager" : "lazy"} />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-obsidian/95 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} enlarged`}
          onClick={() => setLightbox(false)}
          onKeyDown={(e) => e.key === "Escape" && setLightbox(false)}
        >
          <div className="relative max-h-[90vh] max-w-[92vw]" onClick={(e) => e.stopPropagation()}>
            <Image src={current} alt={alt} width={1800} height={1125} className="max-h-[85vh] w-auto rounded-lg object-contain" />
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="absolute -top-11 right-0 text-sm uppercase tracking-[0.2em] text-alabaster/70 hover:text-alabaster"
            >
              Close ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
