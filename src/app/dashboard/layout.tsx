import type { ReactNode } from "react";
import type { Metadata } from "next";
import { requireUser, countUnreadNotifications } from "@/lib/auth";
import { DashNav } from "@/components/dashboard/dash-nav";

export const metadata: Metadata = { title: "My dashboard", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/dashboard");
  const unread = await countUnreadNotifications(user.id);

  return (
    <div className="bg-obsidian pt-16 lg:pt-[4.5rem]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12">
          <aside className="lg:col-span-3 xl:col-span-2">
            <div className="rounded-xl border border-steel bg-carbon p-4">
              <p className="px-2 text-[0.58rem] uppercase tracking-[0.25em] text-alabaster/45">Signed in as</p>
              <p className="mt-1 px-2 font-display text-lg text-alabaster">{user.firstName} {user.lastName}</p>
              <p className="mb-3 px-2 text-[0.68rem] text-alabaster/50">{user.email}</p>
              <DashNav unread={unread} />
            </div>
          </aside>
          <div className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
