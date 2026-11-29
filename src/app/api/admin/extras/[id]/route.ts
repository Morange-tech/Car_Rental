import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { extras, auditLogs } from "@/db/schema";
import { getStaffUser } from "@/lib/auth";

const schema = z.object({ active: z.boolean() });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaffUser();
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const [updated] = await db.update(extras).set({ active: parsed.data.active }).where(eq(extras.id, id)).returning({ id: extras.id });
  if (!updated) return NextResponse.json({ error: "Extra not found" }, { status: 404 });
  await db.insert(auditLogs).values({ userId: staff.id, action: parsed.data.active ? "extra.enabled" : "extra.disabled", entity: "extra", entityId: id });
  return NextResponse.json({ ok: true });
}
