import type { ReactNode } from "react";
import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { title: "Administration", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();

  return (
    <div className="min-h-[100svh] bg-[#09090b] pt-16 text-alabaster lg:pt-[4.5rem]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-steel pb-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-md border border-champagne/40 bg-champagne/10">
              <ShieldCheck size={20} className="text-champagne" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[0.6rem] uppercase tracking-[0.3em] text-champagne">Staff only</p>
              <h1 className="font-display text-xl text-alabaster">Operations Console</h1>
            </div>
          </div>
          <p className="text-[0.72rem] uppercase tracking-[0.2em] text-alabaster/45">{staff.firstName} {staff.lastName} · <span className="text-champagne-2">{staff.role}</span></p>
        </div>

        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12">
          <aside className="lg:col-span-3 xl:col-span-2">
            <div className="rounded-xl border border-steel bg-carbon/70 p-4">
              <AdminNav role={staff.role} />
            </div>
          </aside>
          <div className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
