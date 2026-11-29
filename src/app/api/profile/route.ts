import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser, audit } from "@/lib/auth";

const schema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  licenseNumber: z.string().trim().max(64).optional().or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check your details" }, { status: 400 });

  const { firstName, lastName, phone, licenseNumber } = parsed.data;
  await db
    .update(users)
    .set({ firstName, lastName, phone: phone || null, licenseNumber: licenseNumber || null })
    .where(eq(users.id, user.id));
  await audit(user.id, "profile.updated", "user", user.id);

  return NextResponse.json({ ok: true });
}
