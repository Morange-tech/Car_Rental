import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()) });

export async function POST(req: NextRequest) {
  const rl = rateLimit(`newsletter:${clientIp(req)}`, 6, 10 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please try later" }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });

  await db.insert(newsletterSubscribers).values({ email: parsed.data.email }).onConflictDoNothing();
  return NextResponse.json({ ok: true }, { status: 201 });
}
