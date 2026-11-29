import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { BadgePercent } from "lucide-react";
import { db } from "@/db";
import { promoCodes } from "@/db/schema";
import { fmtDate } from "@/lib/utils";
import { AdminToggle } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const rows = await db.select().from(promoCodes).orderBy(asc(promoCodes.code));

  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Privileges</p>
      <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-alabaster"><BadgePercent size={20} className="text-champagne" aria-hidden="true" /> Promotions</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {rows.map((p) => (
          <div key={p.id} className="card-line flex items-center justify-between gap-4 p-5">
            <div>
              <p className="font-mono text-lg font-bold tracking-[0.2em] text-alabaster">{p.code}</p>
              <p className="mt-0.5 text-[0.82rem] leading-5 text-alabaster/60">{p.description ?? "Member privilege"}</p>
              <p className="mt-2 text-[0.68rem] uppercase tracking-[0.18em] text-alabaster/45">
                {p.percentOff}% off{p.expiresAt ? ` · expires ${fmtDate(p.expiresAt)}` : " · no expiry"}
              </p>
            </div>
            <AdminToggle endpoint={`/api/admin/promos/${p.id}`} active={p.active} onLabel="Live" offLabel="Paused" />
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm text-alabaster/50">No promotions defined.</p>}
      </div>
    </div>
  );
}
