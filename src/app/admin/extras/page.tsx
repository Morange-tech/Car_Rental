import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { extras } from "@/db/schema";
import { gbp } from "@/lib/utils";
import { AdminToggle } from "@/components/admin/action-buttons";

export const dynamic = "force-dynamic";

export default async function AdminExtrasPage() {
  const rows = await db.select().from(extras).orderBy(asc(extras.name));

  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Services & extras</p>
      <h2 className="mt-1 font-display text-2xl text-alabaster">Concierge menu · {rows.length}</h2>

      <div className="card-line mt-4 overflow-x-auto">
        <table className="table-base min-w-[720px]">
          <thead>
            <tr><th>Extra</th><th>Description</th><th className="text-right">Rate</th><th>Active</th></tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className={e.active ? "" : "opacity-60"}>
                <td className="font-medium">{e.name}</td>
                <td className="max-w-72 text-[0.8rem] leading-5 text-alabaster/60">{e.description}</td>
                <td className="text-right font-medium">
                  {e.pricePerDay != null ? `${gbp(e.pricePerDay, { decimals: 2 })} / day` : e.priceFlat != null ? `${gbp(e.priceFlat, { decimals: 2 })} flat` : "—"}
                </td>
                <td><AdminToggle endpoint={`/api/admin/extras/${e.id}`} active={e.active} onLabel="Offered" offLabel="Hidden" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[0.68rem] uppercase tracking-[0.2em] text-alabaster/35">Disabling removes the option from the reservation widget immediately</p>
    </div>
  );
}
