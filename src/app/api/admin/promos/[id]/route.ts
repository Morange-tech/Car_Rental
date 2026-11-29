import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { promoCodes, auditLogs } from "@/db/schema";
import { getStaffUser } from "@/lib/auth";

const schema = z.object({ active: z.boolean() });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaffUser("admin"); // promotions are admin-only
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const [updated] = await db.update(promoCodes).set({ active: parsed.data.active }).where(eq(promoCodes.id, id)).returning({ id: promoCodes.id });
  if (!updated) return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
  await db.insert(auditLogs).values({ userId: staff.id, action: parsed.data.active ? "promo.enabled" : "promo.disabled", entity: "promo_code", entityId: id });
  return NextResponse.json({ ok: true });
}
