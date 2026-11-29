import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, verifyPassword, audit } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128),
});

export async function POST(req: NextRequest) {
  const rl = rateLimit(`login:${clientIp(req)}`, 10, 5 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please wait a few minutes" }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please enter your email and password" }, { status: 400 });

  const [user] = await db.select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
  // Verify against a dummy hash when the user does not exist to blunt user-enumeration timing.
  const hash = user?.passwordHash ?? "$2a$12$e6W6Q2H1zv3wG6tJvUeL5O0hJcVQn5bQn5bQn5bQn5bQn5bQn5bQn5b";
  const ok = await verifyPassword(parsed.data.password, hash);
  if (!user || !ok) return NextResponse.json({ error: "Email or password is incorrect" }, { status: 401 });

  await createSession(user.id, req.headers.get("user-agent"));
  await audit(user.id, "user.login", "user", user.id);

  return NextResponse.json({ ok: true, name: user.firstName, role: user.role });
}
