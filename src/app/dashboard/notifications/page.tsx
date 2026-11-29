import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { Bell } from "lucide-react";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, cn, EmptyState } from "@/lib/utils";
import { MarkAllRead } from "@/components/dashboard/mark-all-read";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser("/dashboard/notifications");
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, user.id))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const hasUnread = rows.some((n) => !n.readAt);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">The house speaks</p>
          <h1 className="mt-1.5 flex items-center gap-3 font-display text-3xl font-medium tracking-tight text-alabaster">
            <Bell size={26} strokeWidth={1.4} className="text-champagne" aria-hidden="true" /> Notifications
          </h1>
        </div>
        {hasUnread && <MarkAllRead />}
      </div>

      {rows.length === 0 ? (
        <div className="mt-6"><EmptyState title="Quiet in here" body="Booking confirmations, handover reminders and concierge notes will arrive here." /></div>
      ) : (
        <ul className="mt-6 space-y-2">
          {rows.map((n) => (
            <li
              key={n.id}
              className={cn(
                "card-line flex items-start gap-4 p-4",
                !n.readAt && "border-champagne/50 bg-champagne/5"
              )}
            >
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.readAt ? "bg-steel" : "bg-champagne")} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-alabaster">{n.title}</p>
                <p className="mt-0.5 text-[0.85rem] leading-6 text-alabaster/65">{n.body}</p>
                <p className="mt-1.5 text-[0.65rem] uppercase tracking-[0.18em] text-alabaster/40">{fmtDateTime(n.createdAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
