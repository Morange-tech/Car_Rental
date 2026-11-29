"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CarFront, CalendarClock, Users, Star, Puzzle, TicketPercent, MailOpen, ArrowLeft, CreditCard, BarChart3, CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarClock, exact: false },
  { href: "/admin/calendar", label: "Reservation calendar", icon: CalendarDays, exact: false },
  { href: "/admin/vehicles", label: "Vehicles", icon: CarFront, exact: false },
  { href: "/admin/customers", label: "Customers", icon: Users, exact: false },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, exact: false },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, exact: false },
  { href: "/admin/reviews", label: "Reviews", icon: Star, exact: false },
  { href: "/admin/extras", label: "Services & extras", icon: Puzzle, exact: false },
  { href: "/admin/promotions", label: "Promotions", icon: TicketPercent, exact: false, adminOnly: true },
  { href: "/admin/messages", label: "Messages", icon: MailOpen, exact: false },
];

export function AdminNav({ role }: { role: string }) {
  const pathname = usePathname();
  const isAdmin = role === "admin";
  return (
    <nav aria-label="Administration" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col">
      {items.filter((item) => !item.adminOnly || isAdmin).map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-md px-3.5 py-2.5 text-[0.75rem] font-medium uppercase tracking-[0.14em] transition-colors",
              active ? "bg-champagne text-obsidian" : "text-alabaster/65 hover:bg-white/5 hover:text-alabaster"
            )}
          >
            <item.icon size={15} strokeWidth={1.6} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
      <div className="my-2 hidden border-t border-steel lg:block" />
      <Link href="/dashboard" className="hidden items-center gap-2.5 rounded-md px-3.5 py-2.5 text-[0.7rem] uppercase tracking-[0.14em] text-alabaster/45 hover:text-alabaster lg:flex">
        <ArrowLeft size={14} aria-hidden="true" /> Member view
      </Link>
    </nav>
  );
}
