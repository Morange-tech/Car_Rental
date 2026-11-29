import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews, vehicles } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  vehicleId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(90),
  body: z.string().trim().min(10).max(800),
});

/** One review per driver per vehicle; re-submission re-enters moderation. */
export async function POST(req: NextRequest) {
  const rl = rateLimit(`review:${clientIp(req)}`, 6, 10 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please try later" }, { status: 429 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in to review" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please complete the review" }, { status: 400 });
  const { vehicleId, rating, title, body } = parsed.data;

  const [vehicle] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });

  await db
    .insert(reviews)
    .values({ vehicleId, userId: user.id, rating, title, body, approved: false })
    .onConflictDoUpdate({
      target: [reviews.vehicleId, reviews.userId],
      set: { rating, title, body, approved: false, createdAt: new Date() },
    });

  return NextResponse.json({ ok: true, message: "Review received — pending editor approval" }, { status: 201 });
}
