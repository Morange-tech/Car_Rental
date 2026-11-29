import {
  pgTable,
  pgEnum,
  uuid,
  text,
  integer,
  boolean,
  numeric,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ── Enums ─────────────────────────────────────────────────────────────── */
export const userRoleEnum = pgEnum("user_role", ["customer", "staff", "manager", "admin"]);
export const bookingStatusEnum = pgEnum("booking_status", [
  "pending_payment",
  "confirmed",
  "active",
  "completed",
  "cancelled",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "succeeded",
  "refunded",
  "partially_refunded",
  "failed",
]);

/* ── Users & auth ──────────────────────────────────────────────────────── */
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phone: text("phone"),
    role: userRoleEnum("role").notNull().default("customer"),
    licenseNumber: text("license_number"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(t.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("sessions_token_hash_unique").on(t.tokenHash), index("sessions_user_idx").on(t.userId)]
);

export const passwordResets = pgTable(
  "password_resets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("password_resets_token_unique").on(t.tokenHash)]
);

/* ── Catalogue ─────────────────────────────────────────────────────────── */
export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [uniqueIndex("categories_slug_unique").on(t.slug)]
);

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id").notNull().references(() => categories.id),
    make: text("make").notNull(),
    model: text("model").notNull(),
    slug: text("slug").notNull(),
    year: integer("year").notNull(),
    tagline: text("tagline"),
    description: text("description"),
    dailyRate: numeric("daily_rate", { precision: 10, scale: 2 }).notNull(),
    deposit: numeric("deposit", { precision: 10, scale: 2 }).notNull().default("0"),
    transmission: text("transmission").notNull(), // Automatic | Manual
    fuelType: text("fuel_type").notNull(), // Petrol | Diesel | Hybrid | Electric
    seats: integer("seats").notNull().default(4),
    doors: integer("doors").notNull().default(2),
    powerBhp: integer("power_bhp").notNull().default(300),
    zeroToSixty: numeric("zero_to_sixty", { precision: 3, scale: 1 }),
    topSpeed: integer("top_speed"),
    imageUrl: text("image_url").notNull(),
    /** Additional gallery images (interior, detail, lifestyle). */
    gallery: text("gallery").array().notNull().default([]),
    /** Bullet-point feature list shown on the vehicle page. */
    features: text("features").array().notNull().default([]),
    featured: boolean("featured").notNull().default(false),
    available: boolean("available").notNull().default(true),
    location: text("location").notNull().default("London — Mayfair Flagship"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("vehicles_slug_unique").on(t.slug),
    index("vehicles_category_idx").on(t.categoryId),
    index("vehicles_available_idx").on(t.available),
  ]
);

export const extras = pgTable("extras", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  pricePerDay: numeric("price_per_day", { precision: 10, scale: 2 }),
  priceFlat: numeric("price_flat", { precision: 10, scale: 2 }),
  active: boolean("active").notNull().default(true),
});

export const promoCodes = pgTable(
  "promo_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    description: text("description"),
    percentOff: integer("percent_off").notNull(),
    active: boolean("active").notNull().default(true),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("promo_codes_code_unique").on(t.code)]
);

/* ── Bookings & payments ───────────────────────────────────────────────── */
export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reference: text("reference").notNull(),
    userId: uuid("user_id").notNull().references(() => users.id),
    vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id),
    pickupLocation: text("pickup_location").notNull(),
    returnLocation: text("return_location").notNull(),
    pickupAt: timestamp("pickup_at", { withTimezone: true }).notNull(),
    returnAt: timestamp("return_at", { withTimezone: true }).notNull(),
    status: bookingStatusEnum("status").notNull().default("pending_payment"),
    dailyRate: numeric("daily_rate", { precision: 10, scale: 2 }).notNull(),
    days: integer("days").notNull(),
    subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
    extrasTotal: numeric("extras_total", { precision: 10, scale: 2 }).notNull().default("0"),
    discountTotal: numeric("discount_total", { precision: 10, scale: 2 }).notNull().default("0"),
    total: numeric("total", { precision: 10, scale: 2 }).notNull(),
    depositAmount: numeric("deposit_amount", { precision: 10, scale: 2 }).notNull().default("0"),
    promoCode: text("promo_code"),
    cancelReason: text("cancel_reason"),
    refundedAmount: numeric("refunded_amount", { precision: 10, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("bookings_reference_unique").on(t.reference),
    index("bookings_user_idx").on(t.userId),
    index("bookings_vehicle_dates_idx").on(t.vehicleId, t.pickupAt, t.returnAt),
    index("bookings_status_idx").on(t.status),
  ]
);

export const bookingExtras = pgTable(
  "booking_extras",
  {
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    extraId: uuid("extra_id").notNull().references(() => extras.id),
    priceEach: numeric("price_each", { precision: 10, scale: 2 }).notNull(),
    quantity: integer("quantity").notNull().default(1),
  },
  (t) => [index("booking_extras_booking_idx").on(t.bookingId)]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    method: text("method").notNull().default("card"),
    status: paymentStatusEnum("status").notNull().default("succeeded"),
    cardLast4: text("card_last4"),
    transactionRef: text("transaction_ref").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)]
);

/* ── Engagement ────────────────────────────────────────────────────────── */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    approved: boolean("approved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("reviews_vehicle_user_unique").on(t.vehicleId, t.userId), index("reviews_vehicle_idx").on(t.vehicleId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)]
);

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("newsletter_email_unique").on(t.email)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    meta: jsonb("meta"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_entity_idx").on(t.entity, t.entityId), index("audit_logs_created_idx").on(t.createdAt)]
);

/* ── Relations ─────────────────────────────────────────────────────────── */
export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
  reviews: many(reviews),
  notifications: many(notifications),
}));
export const categoriesRelations = relations(categories, ({ many }) => ({
  vehicles: many(vehicles),
}));
export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
  category: one(categories, { fields: [vehicles.categoryId], references: [categories.id] }),
  bookings: many(bookings),
  reviews: many(reviews),
}));
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  user: one(users, { fields: [bookings.userId], references: [users.id] }),
  vehicle: one(vehicles, { fields: [bookings.vehicleId], references: [vehicles.id] }),
  extras: many(bookingExtras),
  payments: many(payments),
}));
export const bookingExtrasRelations = relations(bookingExtras, ({ one }) => ({
  booking: one(bookings, { fields: [bookingExtras.bookingId], references: [bookings.id] }),
  extra: one(extras, { fields: [bookingExtras.extraId], references: [extras.id] }),
}));
export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
}));
export const reviewsRelations = relations(reviews, ({ one }) => ({
  vehicle: one(vehicles, { fields: [reviews.vehicleId], references: [vehicles.id] }),
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Category = typeof categories.$inferSelect;
