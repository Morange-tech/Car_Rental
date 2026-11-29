"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Phone, LayoutDashboard, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/fleet", label: "The Fleet" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "The House" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({
  user,
  unread,
}: {
  user: { name: string; role: string } | null;
  unread: number;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  /* Close the mobile panel on route change. This runs in an effect
     (not during render) because `pathname` comes from usePathname(),
     which is backed by useSyncExternalStore — calling setState off it
     directly in the render body was retriggering that store's
     subscription on every render and crashing with
     "Maximum update depth exceeded". */
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isStaff = user?.role === "admin" || user?.role === "staff";

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-all duration-300",
        scrolled ? "border-steel bg-obsidian/90 backdrop-blur-xl" : "border-transparent bg-obsidian/40 backdrop-blur-md"
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded focus:bg-champagne focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-obsidian"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[4.5rem]">
        {/* Wordmark */}
        <Link href="/" className="group flex shrink-0 items-baseline gap-2" aria-label="Aurelia Motors — home">
          <span className="font-display text-[1.55rem] font-semibold tracking-[0.22em] text-alabaster transition-colors group-hover:text-alabaster">
            AURELIA
          </span>
          <span className="hidden text-[0.58rem] font-semibold uppercase tracking-[0.4em] text-champagne sm:inline">
            Motors
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "text-[0.78rem] font-medium uppercase tracking-[0.18em] text-alabaster/75 transition-colors hover:text-champagne-2",
                pathname.startsWith(l.href) && "text-champagne-2"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <a
            href="tel:+442079460000"
            className="flex items-center gap-2 text-[0.78rem] font-medium text-alabaster/70 transition-colors hover:text-alabaster"
          >
            <Phone size={13} strokeWidth={1.75} aria-hidden="true" /> 020 7946 0000
          </a>
          {user ? (
            <>
              <Link href="/dashboard" className="relative btn btn-ghost !border-steel !px-4 !py-2 text-[0.78rem] uppercase tracking-[0.18em]">
                <UserRound size={14} aria-hidden="true" /> {user.name}
                {unread > 0 && (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-champagne text-[0.6rem] font-bold text-obsidian"
                    aria-label={`${unread} unread notifications`}
                  >
                    {unread}
                  </span>
                )}
              </Link>
              {isStaff && (
                <Link href="/admin" title="Administration" aria-label="Administration" className="text-alabaster/70 transition-colors hover:text-champagne-2">
                  <ShieldCheck size={18} strokeWidth={1.5} />
                </Link>
              )}
              <form action="/api/auth/logout" method="post">
                <button type="submit" aria-label="Sign out" className="text-alabaster/60 transition-colors hover:text-alabaster">
                  <LogOut size={17} strokeWidth={1.5} />
                </button>
              </form>
            </>
          ) : (
            <Link href="/login" className="text-[0.78rem] font-medium uppercase tracking-[0.18em] text-alabaster/75 transition-colors hover:text-alabaster">
              Sign in
            </Link>
          )}
          <Link href="/fleet" className="btn btn-gold !px-5 !py-2.5 text-[0.78rem] uppercase tracking-[0.18em]">
            Reserve
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className="inline-flex h-11 w-11 items-center justify-center text-alabaster lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile panel */}
      <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id="mobile-nav"
          ref={panelRef}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-t border-steel bg-obsidian/95 backdrop-blur-xl lg:hidden"
        >
          <div className="space-y-1 px-5 py-5">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="block rounded-md px-3 py-3 text-sm font-medium uppercase tracking-[0.18em] text-alabaster/80 transition-colors hover:bg-white/5 hover:text-champagne-2"
              >
                {l.label}
              </Link>
            ))}
            <div className="hairline my-3 border-t" />
            {user ? (
              <>
                <Link href="/dashboard" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-alabaster/85 hover:bg-white/5">
                  <LayoutDashboard size={16} aria-hidden="true" /> My dashboard {unread > 0 && <span className="text-champagne">({unread} new)</span>}
                </Link>
                {isStaff && (
                  <Link href="/admin" className="flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium text-alabaster/85 hover:bg-white/5">
                    <ShieldCheck size={16} aria-hidden="true" /> Administration
                  </Link>
                )}
                <form action="/api/auth/logout" method="post">
                  <button type="submit" className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-medium text-alabaster/70 hover:bg-white/5">
                    <LogOut size={16} aria-hidden="true" /> Sign out
                  </button>
                </form>
              </>
            ) : (
              <Link href="/login" className="block rounded-md px-3 py-3 text-sm font-medium uppercase tracking-[0.18em] text-alabaster/80 hover:bg-white/5">
                Sign in
              </Link>
            )}
            <Link href="/fleet" className="btn btn-gold mt-2 w-full text-xs uppercase tracking-[0.2em]">
              Reserve a vehicle
            </Link>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </header>
  );
}
