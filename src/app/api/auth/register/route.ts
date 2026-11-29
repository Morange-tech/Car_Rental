import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, audit } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const schema = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128)
    .regex(/[A-Z]/, "One uppercase letter required")
    .regex(/[0-9]/, "One digit required"),
  phone: z.string().trim().max(32).optional().or(z.literal("")),
  licenseNumber: z.string().trim().max(64).optional().or(z.literal("")),
  acceptTerms: z.literal(true, "Please accept the terms"),
});

export async function POST(req: NextRequest) {
  const rl = rateLimit(`register:${clientIp(req)}`, 8, 10 * 60_000);
  if (!rl.allowed) return NextResponse.json({ error: "Too many attempts — please try later" }, { status: 429 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check your details" }, { status: 400 });
  }
  const { firstName, lastName, email, password, phone, licenseNumber } = parsed.data;

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });

  const [user] = await db
    .insert(users)
    .values({
      firstName,
      lastName,
      email,
      passwordHash: await hashPassword(password),
      phone: phone || null,
      licenseNumber: licenseNumber || null,
      emailVerifiedAt: new Date(), // demo: no SMTP in this environment — treated as verified
    })
    .returning();

  await createSession(user.id, req.headers.get("user-agent"));
  await audit(user.id, "user.registered", "user", user.id, { email });

  return NextResponse.json({ ok: true, name: user.firstName }, { status: 201 });
}
