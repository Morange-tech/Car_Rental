import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews, auditLogs } from "@/db/schema";
import { getStaffUser } from "@/lib/auth";

const schema = z.object({ action: z.enum(["approve", "unapprove", "delete"]) });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const staff = await getStaffUser();
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Unknown action" }, { status: 400 });

  if (parsed.data.action === "delete") {
    const [deleted] = await db.delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id });
    if (!deleted) return NextResponse.json({ error: "Review not found" }, { status: 404 });
    await db.insert(auditLogs).values({ userId: staff.id, action: "review.deleted", entity: "review", entityId: id });
    return NextResponse.json({ ok: true });
  }

  const approved = parsed.data.action === "approve";
  const [updated] = await db.update(reviews).set({ approved }).where(eq(reviews.id, id)).returning({ id: reviews.id });
  if (!updated) return NextResponse.json({ error: "Review not found" }, { status: 404 });
  await db.insert(auditLogs).values({ userId: staff.id, action: approved ? "review.approved" : "review.unapproved", entity: "review", entityId: id });
  return NextResponse.json({ ok: true });
}
