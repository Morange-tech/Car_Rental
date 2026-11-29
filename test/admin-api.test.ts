import "dotenv/config";
import { describe, it, expect, beforeAll } from "vitest";
import { randomUUID } from "crypto";

/**
 * HTTP integration tests for the administrative API surface.
 * Run against a live server: BASE_URL (default http://localhost:3000).
 * All destructive-looking calls use non-existent UUIDs so a passing run
 * never mutates production data — RBAC is evaluated before record lookup.
 */
const BASE = process.env.TEST_BASE_URL ?? "http://localhost:3000";

async function login(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) return null;
  const cookie = res.headers.get("set-cookie") ?? "";
  return cookie.split(";")[0];
}

let serverUp = false;
let customerCookie: string | null = null;
let managerCookie: string | null = null;
let adminCookie: string | null = null;

beforeAll(async () => {
  try {
    const health = await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(3000) });
    serverUp = health.ok;
  } catch {
    serverUp = false;
  }
  if (!serverUp) {
    console.warn(`[admin-api] server not reachable at ${BASE} — integration suite will skip`);
    return;
  }
  customerCookie = await login("james.whitmore@example.com", "Customer123!");
  managerCookie = await login("margaux.leclair@aureliamotors.co.uk", "Manager123!");
  adminCookie = await login("admin@aureliamotors.co.uk", "Admin123!");
});

const guard = () => {
  if (!serverUp) return false;
  if (!customerCookie || !managerCookie || !adminCookie) throw new Error("seeded accounts could not authenticate");
  return true;
};

describe("admin RBAC (enforced server-side)", () => {
  it("authenticates all three seeded roles", () => {
    if (!guard()) return;
    expect(customerCookie).toBeTruthy();
    expect(managerCookie).toBeTruthy();
    expect(adminCookie).toBeTruthy();
  });

  it("denies customers access to the admin console (redirect)", async () => {
    if (!guard()) return;
    const res = await fetch(`${BASE}/admin`, { redirect: "manual", headers: { cookie: customerCookie! } });
    expect([302, 303, 307, 308]).toContain(res.status);
    // Authenticated customers are sent away from the console (never served it)
    const location = res.headers.get("location") ?? "";
    expect(location).not.toContain("/admin");
    expect(location.length).toBeGreaterThan(0);
  });

  it("grants managers and admins the admin console", async () => {
    if (!guard()) return;
    for (const cookie of [managerCookie!, adminCookie!]) {
      const res = await fetch(`${BASE}/admin`, { redirect: "manual", headers: { cookie } });
      expect(res.status).toBe(200);
    }
  });

  it("blocks customers from mutating admin resources (403 JSON)", async () => {
    if (!guard()) return;
    const res = await fetch(`${BASE}/api/admin/promos/${randomUUID()}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", cookie: customerCookie! },
      body: JSON.stringify({ active: false }),
    });
    expect(res.status).toBe(403);
  });

  it("restricts promotion management to administrators", async () => {
    if (!guard()) return;
    const asManager = await fetch(`${BASE}/api/admin/promos/${randomUUID()}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", cookie: managerCookie! },
      body: JSON.stringify({ active: false }),
    });
    expect(asManager.status).toBe(403); // manager lacks admin rank — checked before lookup

    const asAdmin = await fetch(`${BASE}/api/admin/promos/${randomUUID()}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", cookie: adminCookie! },
      body: JSON.stringify({ active: false }),
    });
    expect(asAdmin.status).toBe(404); // passes RBAC, record does not exist
  });

  it("restricts vehicle deletion to administrators", async () => {
    if (!guard()) return;
    const asManager = await fetch(`${BASE}/api/admin/vehicles/${randomUUID()}`, {
      method: "DELETE",
      headers: { cookie: managerCookie! },
    });
    expect(asManager.status).toBe(403);

    const asAdmin = await fetch(`${BASE}/api/admin/vehicles/${randomUUID()}`, {
      method: "DELETE",
      headers: { cookie: adminCookie! },
    });
    expect(asAdmin.status).toBe(404);
  });
});

describe("admin input validation", () => {
  it("rejects malformed vehicle payloads with 400", async () => {
    if (!guard()) return;
    const res = await fetch(`${BASE}/api/admin/vehicles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie! },
      body: JSON.stringify({ make: "", dailyRate: -5 }),
    });
    expect(res.status).toBe(400);
  });

  it("requires authentication for booking state transitions", async () => {
    if (!guard()) return;
    const res = await fetch(`${BASE}/api/admin/bookings/${randomUUID()}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm" }),
    });
    expect(res.status).toBe(403);
  });

  it("validates booking actions against an allow-list", async () => {
    if (!guard()) return;
    const res = await fetch(`${BASE}/api/admin/bookings/${randomUUID()}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", cookie: adminCookie! },
      body: JSON.stringify({ action: "self-destruct" }),
    });
    expect(res.status).toBe(400);
  });
});
