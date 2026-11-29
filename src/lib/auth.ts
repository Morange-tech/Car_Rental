import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, sessions, users, type User } from "@/db/schema";

export const SESSION_COOKIE = "aurelia_session";
const SESSION_TTL_DAYS = 14;

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);

export const sha256 = (input: string) => createHash("sha256").update(input).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");

/** Creates a server-side session and sets an httpOnly, SameSite=Lax cookie. */
export async function createSession(userId: string, userAgent?: string | null) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);
  await db.insert(sessions).values({ userId, tokenHash: sha256(token), expiresAt, userAgent: userAgent ?? null });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
  }
  store.delete(SESSION_COOKIE);
}

/** Returns the authenticated user or null. Never trusts client claims. */
export async function getSessionUser(): Promise<User | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0]?.user ?? null;
}

export async function requireUser(next?: string): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  return user;
}

/* ── Role hierarchy (enforced server-side on every admin route) ──────────
   customer (0) < manager / legacy staff (1) < admin (2)
   Manager = operational access: bookings, vehicles (no delete), customers,
   payments, reports, moderation, messages.
   Admin   = full access, including destructive operations & promotions.   */
export type AdminRole = "manager" | "admin";
export const roleRank = (role: string): number =>
  role === "admin" ? 2 : role === "manager" || role === "staff" ? 1 : 0;

/** Admin area guard: managers and admins only. */
export async function requireStaff(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (roleRank(user.role) < 1) redirect("/");
  return user;
}

/** API variant — returns null instead of redirecting so routes can answer 401/403 JSON. */
export async function getStaffUser(min: AdminRole = "manager"): Promise<User | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return roleRank(user.role) >= (min === "admin" ? 2 : 1) ? user : null;
}

/** Constant-time comparison for password-reset flows. */
export function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export async function audit(
  userId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: Record<string, unknown>
) {
  try {
    await db.insert(auditLogs).values({ userId, action, entity, entityId: entityId ?? null, meta: meta ?? null });
  } catch (err) {
    // Audit logging must never take the request down — but it must be loud.
    console.error("[audit] failed to write audit log", err);
  }
}

export async function countUnreadNotifications(userId: string) {
  const { notifications } = await import("@/db/schema");
  const rows = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return rows.length;
}
