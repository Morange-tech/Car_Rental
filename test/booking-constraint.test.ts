import "dotenv/config";
import { describe, it, expect, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { bookings, categories, users, vehicles } from "../src/db/schema";
import { hashPassword } from "../src/lib/auth";
import { randomBytes } from "crypto";

/**
 * Critical database-level invariant: the `bookings_no_overlap` exclusion
 * constraint must reject concurrent double-booking of the same vehicle —
 * this is the last line of defence behind the application-level check.
 */
describe("double-booking exclusion constraint", () => {
  const suffix = randomBytes(4).toString("hex");
  let userId = "";
  let vehicleId = "";

  afterAll(async () => {
    await db.delete(bookings).where(eq(bookings.userId, userId));
    await db.delete(users).where(eq(users.id, userId));
    await db.delete(vehicles).where(eq(vehicles.id, vehicleId));
  });

  it("rejects an overlapping live booking for the same vehicle", async () => {
    const [cat] = await db.select().from(categories).limit(1);
    expect(cat).toBeTruthy();

    const [user] = await db
      .insert(users)
      .values({
        email: `constraint-test-${suffix}@example.com`,
        passwordHash: await hashPassword("Constraint123!"),
        firstName: "Constraint",
        lastName: `Test${suffix}`,
        role: "customer",
        emailVerifiedAt: new Date(),
      })
      .returning();
    userId = user.id;

    const [vehicle] = await db
      .insert(vehicles)
      .values({
        categoryId: cat!.id,
        make: "Test",
        model: `Overlap ${suffix}`,
        slug: `test-overlap-${suffix}`,
        year: 2026,
        dailyRate: "100.00",
        deposit: "0.00",
        transmission: "Automatic",
        fuelType: "Petrol",
        seats: 4,
        doors: 4,
        powerBhp: 200,
        imageUrl: "https://images.pexels.com/photos/6239334/pexels-photo-6239334.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1260",
        location: "London — Mayfair Flagship",
      })
      .returning();
    vehicleId = vehicle.id;

    const base = {
      userId,
      vehicleId,
      pickupLocation: "London — Mayfair Flagship",
      returnLocation: "London — Mayfair Flagship",
      dailyRate: "100.00",
      days: 3,
      subtotal: "300.00",
      total: "300.00",
      depositAmount: "0.00",
    };

    const [first] = await db
      .insert(bookings)
      .values({
        ...base,
        reference: `TST-${suffix}-A`,
        status: "confirmed",
        pickupAt: new Date("2027-08-10T10:00:00Z"),
        returnAt: new Date("2027-08-13T10:00:00Z"),
      })
      .returning();
    expect(first.id).toBeTruthy();

    // Overlapping window → must be rejected by the exclusion constraint (23P01).
    // Drizzle wraps the driver error in DrizzleQueryError, so read `cause`.
    const err = await db
      .insert(bookings)
      .values({
        ...base,
        reference: `TST-${suffix}-B`,
        status: "confirmed",
        pickupAt: new Date("2027-08-12T10:00:00Z"),
        returnAt: new Date("2027-08-15T10:00:00Z"),
      })
      .then(
        () => null,
        (e: unknown) => e as { cause?: { code?: string; constraint?: string }; code?: string }
      );
    expect(err).not.toBeNull();
    const code = err?.cause?.code ?? err?.code;
    const constraint = err?.cause?.constraint ?? "";
    expect(code).toBe("23P01");
    expect(constraint).toContain("bookings_no_overlap");
  }, 20_000);

  it("allows a non-overlapping booking for the same vehicle", async () => {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
    if (!vehicle) return; // previous test failed; its assertion already reported

    const created = await db
      .insert(bookings)
      .values({
        userId,
        vehicleId,
        reference: `TST-${suffix}-C`,
        status: "confirmed",
        pickupLocation: "London — Mayfair Flagship",
        returnLocation: "London — Mayfair Flagship",
        pickupAt: new Date("2027-09-10T10:00:00Z"),
        returnAt: new Date("2027-09-12T10:00:00Z"),
        dailyRate: "100.00",
        days: 2,
        subtotal: "200.00",
        total: "200.00",
        depositAmount: "0.00",
      })
      .returning();
    expect(created).toHaveLength(1);
  }, 20_000);
});
