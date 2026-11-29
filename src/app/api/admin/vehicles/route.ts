import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, vehicles } from "@/db/schema";
import { getStaffUser, audit } from "@/lib/auth";

const schema = z.object({
  make: z.string().trim().min(1).max(60),
  model: z.string().trim().min(1).max(80),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(90),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 1),
  categoryId: z.string().uuid(),
  tagline: z.string().trim().max(180).optional().or(z.literal("")),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
  dailyRate: z.number().positive().max(100000),
  deposit: z.number().min(0).max(100000),
  transmission: z.string().trim().min(2).max(40),
  fuelType: z.string().trim().min(2).max(30),
  seats: z.number().int().min(1).max(12),
  doors: z.number().int().min(1).max(6),
  powerBhp: z.number().int().min(50).max(3000),
  zeroToSixty: z.number().min(1).max(30).nullable().optional(),
  topSpeed: z.number().int().min(60).max(350).nullable().optional(),
  imageUrl: z.string().url().max(500),
  gallery: z.array(z.string().url().max(500)).max(6).default([]),
  features: z.array(z.string().trim().min(2).max(140)).max(10).default([]),
  featured: z.boolean().default(false),
  available: z.boolean().default(true),
  location: z.string().trim().min(2).max(120),
});

export async function POST(req: NextRequest) {
  const staff = await getStaffUser();
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid vehicle" }, { status: 400 });
  const d = parsed.data;

  // Verify the category exists — no orphan rows.
  const [cat] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, d.categoryId)).limit(1);
  if (!cat) return NextResponse.json({ error: "Unknown category" }, { status: 400 });

  try {
    const [created] = await db
      .insert(vehicles)
      .values({
        ...d,
        tagline: d.tagline || null,
        description: d.description || null,
        dailyRate: d.dailyRate.toFixed(2),
        deposit: d.deposit.toFixed(2),
        zeroToSixty: d.zeroToSixty != null ? String(d.zeroToSixty) : null,
      })
      .returning();
    await audit(staff.id, "vehicle.created", "vehicle", created.id, { slug: created.slug });
    return NextResponse.json({ ok: true, id: created.id, slug: created.slug }, { status: 201 });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "23505") return NextResponse.json({ error: "That slug is already in use" }, { status: 409 });
    console.error("[admin.vehicles] create failed", err);
    return NextResponse.json({ error: "Could not create the vehicle" }, { status: 500 });
  }
}
