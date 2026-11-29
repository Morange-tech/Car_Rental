import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, sessions, users } from "@/db/schema";
import { sha256, hashPassword, audit } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  token: z.string().min(20).max(200),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "One uppercase letter required")
    .regex(/[0-9]/, "One digit required"),
});

export async function POST(req: NextRequest) {
  const rl = rateLimit(`reset:${clientIp(req)}`, 8, 15 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please try later" }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }

  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(
      and(
        eq(passwordResets.tokenHash, sha256(parsed.data.token)),
        gt(passwordResets.expiresAt, new Date()),
        isNull(passwordResets.usedAt)
      )
    )
    .limit(1);
  if (!reset) return NextResponse.json({ error: "This reset link is invalid or has expired" }, { status: 400 });

  const passwordHash = await hashPassword(parsed.data.password);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, reset.userId));
    await tx.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, reset.id));
    // Invalidate every live session for this account.
    await tx.delete(sessions).where(eq(sessions.userId, reset.userId));
  });
  await audit(reset.userId, "password.reset_completed", "user", reset.userId);

  return NextResponse.json({ ok: true });
}
