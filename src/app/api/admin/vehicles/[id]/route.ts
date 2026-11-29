import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, vehicles } from "@/db/schema";
import { getStaffUser, audit } from "@/lib/auth";

const patchSchema = z.object({
  make: z.string().trim().min(1).max(60).optional(),
  model: z.string().trim().min(1).max(80).optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(90).optional(),
  year: z.number().int().min(1950).max(new Date().getFullYear() + 1).optional(),
  categoryId: z.string().uuid().optional(),
  tagline: z.string().trim().max(180).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  dailyRate: z.number().positive().max(100000).optional(),
  deposit: z.number().min(0).max(100000).optional(),
  transmission: z.string().trim().min(2).max(40).optional(),
  fuelType: z.string().trim().min(2).max(30).optional(),
  seats: z.number().int().min(1).max(12).optional(),
  doors: z.number().int().min(1).max(6).optional(),
  powerBhp: z.number().int().min(50).max(3000).optional(),
  zeroToSixty: z.number().min(1).max(30).nullable().optional(),
  topSpeed: z.number().int().min(60).max(350).nullable().optional(),
  imageUrl: z.string().url().max(500).optional(),
  gallery: z.array(z.string().url().max(500)).max(6).optional(),
  features: z.array(z.string().trim().min(2).max(140)).max(10).optional(),
  featured: z.boolean().optional(),
  available: z.boolean().optional(),
  location: z.string().trim().min(2).max(120).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const staff = await getStaffUser();
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid update" }, { status: 400 });

  const d = parsed.data;
  const set: Record<string, unknown> = { ...d };
  if (d.dailyRate != null) set.dailyRate = d.dailyRate.toFixed(2);
  if (d.deposit != null) set.deposit = d.deposit.toFixed(2);
  if (d.zeroToSixty !== undefined) set.zeroToSixty = d.zeroToSixty != null ? String(d.zeroToSixty) : null;

  const [updated] = await db.update(vehicles).set(set).where(eq(vehicles.id, id)).returning({ id: vehicles.id });
  if (!updated) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  await audit(staff.id, "vehicle.updated", "vehicle", id, d);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  // Destructive — administrator only, enforced server-side.
  const staff = await getStaffUser("admin");
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const [{ total }] = await db.select({ total: count() }).from(bookings).where(eq(bookings.vehicleId, id));
  if (total > 0) {
    return NextResponse.json({ error: "This vehicle has booking history — mark it unavailable instead of deleting." }, { status: 409 });
  }
  const [deleted] = await db.delete(vehicles).where(eq(vehicles.id, id)).returning({ id: vehicles.id });
  if (!deleted) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
  await audit(staff.id, "vehicle.deleted", "vehicle", id);
  return NextResponse.json({ ok: true });
}
