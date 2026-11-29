"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, CalendarClock, CreditCard, Bell, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/dashboard/bookings", label: "My bookings", icon: CalendarClock, exact: false },
  { href: "/dashboard/payments", label: "Payments", icon: CreditCard, exact: false },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell, exact: false },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound, exact: false },
];

export function DashNav({ unread }: { unread: number }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col">
      {items.map((item) => {
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-md px-3.5 py-2.5 text-[0.78rem] font-medium uppercase tracking-[0.14em] transition-colors",
              active ? "bg-obsidian text-alabaster" : "text-alabaster/60 hover:bg-steel hover:text-alabaster"
            )}
          >
            <item.icon size={15} strokeWidth={1.6} aria-hidden="true" />
            {item.label}
            {item.href === "/dashboard/notifications" && unread > 0 && (
              <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-champagne px-1.5 text-[0.6rem] font-bold text-obsidian">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
