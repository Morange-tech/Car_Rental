import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { MailOpen, Reply } from "lucide-react";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { fmtDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(80);

  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Concierge desk</p>
      <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-alabaster"><MailOpen size={20} className="text-champagne" aria-hidden="true" /> Messages · {rows.length}</h2>

      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-alabaster/50">The desk is clear — no messages yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {rows.map((m) => (
            <li key={m.id} className="card-line p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-alabaster">{m.name} <span className="font-normal text-alabaster/45">· {m.email}</span></p>
                  <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.18em] text-alabaster/45">{m.subject} · {fmtDateTime(m.createdAt)}</p>
                </div>
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className="btn btn-outline !px-3 !py-2 text-[0.62rem] uppercase tracking-[0.18em]">
                  <Reply size={12} aria-hidden="true" /> Reply
                </a>
              </div>
              <p className="mt-3 text-[0.88rem] leading-6 text-alabaster/75">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
