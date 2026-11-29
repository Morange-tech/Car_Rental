import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { randomToken, sha256, audit } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().email().transform((v) => v.toLowerCase()) });

/**
 * Password reset without email infrastructure:
 * in this environment no SMTP relay is configured, so — rather than pretend
 * to send email — the reset link is returned directly to the requester and
 * clearly labelled as a development delivery. In production this route must
 * enqueue a mail job and respond without exposing the token.
 */
export async function POST(req: NextRequest) {
  const rl = rateLimit(`forgot:${clientIp(req)}`, 5, 15 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please try later" }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter a valid email" }, { status: 400 });

  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  const generic = { message: "If an account exists for that address, a reset link has been issued." };
  if (!user) return NextResponse.json(generic);

  const token = randomToken();
  await db.insert(passwordResets).values({
    userId: user.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 30 * 60_000),
  });
  await audit(user.id, "password.reset_requested", "user", user.id);

  const origin = req.headers.get("origin") ?? new URL(req.url).origin;
  return NextResponse.json({
    ...generic,
    devResetUrl: `${origin}/reset-password/${token}`, // development delivery — see block comment above
    expiresInMinutes: 30,
  });
}
