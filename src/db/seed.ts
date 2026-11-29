/**
 * Database seed — realistic flagship-fleet data for Aurelia Motors.
 * Idempotent: clears and re-inserts all rows. Run: npx tsx src/db/seed.ts
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  auditLogs,
  bookingExtras,
  bookings,
  categories,
  contactMessages,
  extras,
  newsletterSubscribers,
  notifications,
  passwordResets,
  payments,
  promoCodes,
  reviews,
  sessions,
  users,
  vehicles,
} from "./schema";

const P = (id: number, w = 1260) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=${w}`;

async function main() {
  console.log("Seeding Aurelia Motors…");

  // ── Wipe in dependency order ──────────────────────────────────────────
  await db.delete(payments);
  await db.delete(bookingExtras);
  await db.delete(bookings);
  await db.delete(reviews);
  await db.delete(notifications);
  await db.delete(vehicles);
  await db.delete(categories);
  await db.delete(extras);
  await db.delete(promoCodes);
  await db.delete(passwordResets);
  await db.delete(sessions);
  await db.delete(auditLogs);
  await db.delete(contactMessages);
  await db.delete(newsletterSubscribers);
  await db.delete(users);

  // ── Users ───────────────────────────────────────────────────────────────
  const [adminHash, customerHash, reviewerHash] = await Promise.all([
    bcrypt.hash("Admin123!", 12),
    bcrypt.hash("Customer123!", 12),
    bcrypt.hash("Reviewer123!", 12),
  ]);
  const [admin] = await db
    .insert(users)
    .values({
      email: "admin@aureliamotors.co.uk",
      passwordHash: adminHash,
      firstName: "Alexandra",
      lastName: "Reyes",
      phone: "+44 20 7946 0010",
      role: "admin",
      emailVerifiedAt: new Date(),
    })
    .returning();
  const [customer] = await db
    .insert(users)
    .values({
      email: "james.whitmore@example.com",
      passwordHash: customerHash,
      firstName: "James",
      lastName: "Whitmore",
      phone: "+44 7700 900123",
      role: "customer",
      licenseNumber: "WHITM880123J9WAB",
      emailVerifiedAt: new Date(),
    })
    .returning();
  const [manager] = await db
    .insert(users)
    .values({
      email: "margaux.leclair@aureliamotors.co.uk",
      passwordHash: await bcrypt.hash("Manager123!", 12),
      firstName: "Margaux",
      lastName: "LeClair",
      phone: "+44 20 7946 0022",
      role: "manager",
      emailVerifiedAt: new Date(),
    })
    .returning();
  void manager;
  const [reviewer1, reviewer2] = await db
    .insert(users)
    .values([
      { email: "sofia.almeida@example.com", passwordHash: reviewerHash, firstName: "Sofia", lastName: "Almeida", role: "customer", emailVerifiedAt: new Date() },
      { email: "daniel.okafor@example.com", passwordHash: reviewerHash, firstName: "Daniel", lastName: "Okafor", role: "customer", emailVerifiedAt: new Date() },
    ])
    .returning();

  // ── Categories ─────────────────────────────────────────────────────────
  const cat = (name: string, slug: string, description: string, sortOrder: number) => ({
    name,
    slug,
    description,
    sortOrder,
  });
  const insertedCats = await db
    .insert(categories)
    .values([
      cat("Sports & Performance", "sports-performance", "Precision-built machines for the driver who values feedback and pace.", 1),
      cat("Supercars", "supercars", "Limit-production flagships. Theatre, sound and speed, delivered.", 2),
      cat("Grand Tourers", "grand-tourers", "Continent-swallowing refinement — including a small collection of classics.", 3),
      cat("Ultra Luxury", "ultra-luxury", "Chauffeur-grade saloons with hand-finished interiors and near-silent cabins.", 4),
      cat("SUV & 4×4", "suv-4x4", "Commanding presence for the country estate, the city and everything between.", 5),
      cat("Executive", "executive", "Discreet, impeccable business class motoring for every working day.", 6),
    ])
    .returning();
  const catId = Object.fromEntries(insertedCats.map((c) => [c.slug, c.id])) as Record<string, string>;

  // ── Vehicles ───────────────────────────────────────────────────────────
  type V = typeof vehicles.$inferInsert;
  const fleet: V[] = [
    {
      categoryId: catId["sports-performance"], make: "Porsche", model: "911 Carrera 4S", slug: "porsche-911-carrera-4s",
      year: 2024, tagline: "The benchmark sports car, shaped by seven decades of obsession.",
      description: "Twin-turbo flat-six, all-wheel drive and the most communicative steering in its class. Finished in GT Silver over black extended leather, delivered with the full Porsche Approved warranty.",
      dailyRate: "425.00", deposit: "1500.00", transmission: "PDK Automatic", fuelType: "Petrol", seats: 4, doors: 2,
      powerBhp: 450, zeroToSixty: "3.3", topSpeed: 191, imageUrl: P(6239334), featured: true, location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["sports-performance"], make: "Mercedes-AMG", model: "GT 63 S 4-Door", slug: "amg-gt-63-s",
      year: 2024, tagline: "Everyday usability. Unreasonable theatre.",
      description: "AMG's grandest missile: 585 bhp handcrafted V8, rear-axle steering and a cabin that redefines the segment. Available with optional chauffeur briefing pack.",
      dailyRate: "465.00", deposit: "1500.00", transmission: "Automatic", fuelType: "Petrol", seats: 5, doors: 4,
      powerBhp: 585, zeroToSixty: "3.1", topSpeed: 196, imageUrl: P(20484408), location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["supercars"], make: "Ferrari", model: "Roma", slug: "ferrari-roma",
      year: 2024, tagline: "La nuova dolce vita.",
      description: "A front-engined V8 grand-tourer of startling beauty. Rosso Portofino over beige Frau leather, fitted with the Assetto Fiorano handling package and Ferrari's extended maintenance plan.",
      dailyRate: "890.00", deposit: "5000.00", transmission: "Automatic", fuelType: "Petrol", seats: 2, doors: 2,
      powerBhp: 620, zeroToSixty: "3.4", topSpeed: 199, imageUrl: P(26928379), featured: true, location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["grand-tourers"], make: "Aston Martin", model: "DB5 Vantage (1965)", slug: "aston-martin-db5-vantage",
      year: 1965, tagline: "The original. The icon. The one from the films.",
      description: "A numbers-matching DB5 with factory Vantage specification, manual overdrive gearbox and a recent full bare-metal respray in DB5 Gold. Two-day minimum hire; full handover briefing included.",
      dailyRate: "640.00", deposit: "5000.00", transmission: "Manual", fuelType: "Petrol", seats: 2, doors: 2,
      powerBhp: 282, zeroToSixty: "8.1", topSpeed: 143, imageUrl: P(25811935), location: "London — Kensington Gallery",
    },
    {
      categoryId: catId["grand-tourers"], make: "Lamborghini", model: "Miura SV (1971)", slug: "lamborghini-miura-sv",
      year: 1971, tagline: "The first supercar. Still talking.",
      description: "A matching-numbers Miura SV in Arancio Miura, supplied with its original service book and a discreet tracking system. Strictly by application and full deposit; our curator rides along on first outings.",
      dailyRate: "950.00", deposit: "10000.00", transmission: "Manual", fuelType: "Petrol", seats: 2, doors: 2,
      powerBhp: 370, zeroToSixty: "5.6", topSpeed: 175, imageUrl: P(9545545), location: "London — Kensington Gallery",
    },
    {
      categoryId: catId["ultra-luxury"], make: "Mercedes-Maybach", model: "S 680 Pullman", slug: "maybach-s680-pullman",
      year: 2024, tagline: "A private jet, lowered to axle height.",
      description: "Hand-built V12, executive rear seating with calf rests, champagne fridge, individual rear displays and a partition-ready rear bulkhead. Chauffeur optional; discretion standard.",
      dailyRate: "720.00", deposit: "2500.00", transmission: "Automatic", fuelType: "Petrol", seats: 5, doors: 4,
      powerBhp: 621, zeroToSixty: "4.4", topSpeed: 155, imageUrl: P(31040128), featured: true, location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["ultra-luxury"], make: "Mercedes-Benz", model: "S 580 e L", slug: "mercedes-s580e",
      year: 2024, tagline: "First-class silence, plugged in.",
      description: "The long-wheelbase S-Class hybrid: 40 miles of silent EV range, active road-noise cancellation and an interior of open-pore walnut and Nappa. Perfect for Heathrow transfers.",
      dailyRate: "580.00", deposit: "2500.00", transmission: "Automatic", fuelType: "Hybrid", seats: 5, doors: 4,
      powerBhp: 510, zeroToSixty: "5.1", topSpeed: 155, imageUrl: P(11877375), location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["executive"], make: "BMW", model: "760i M Sport", slug: "bmw-760i-m-sport",
      year: 2024, tagline: "The boardroom, mobile.",
      description: "V8 flagship with the Executive Pack, rear theatre screens and Merino leather in Tartufo. Includes guaranteed 3-hour response for any roadside requirement.",
      dailyRate: "390.00", deposit: "1000.00", transmission: "Automatic", fuelType: "Petrol", seats: 5, doors: 4,
      powerBhp: 536, zeroToSixty: "4.3", topSpeed: 155, imageUrl: P(18029642), location: "London — Canary Wharf",
    },
    {
      categoryId: catId["executive"], make: "Mercedes-Benz", model: "E 220 d AMG Line", slug: "mercedes-e220d",
      year: 2024, tagline: "The definitive company-car expression of taste.",
      description: "Executive saloon with AMG Line styling, ambient lighting and the latest MBUX. Ideal for week-long hires; attractive weekly rate settlement on account.",
      dailyRate: "185.00", deposit: "750.00", transmission: "Automatic", fuelType: "Diesel", seats: 5, doors: 4,
      powerBhp: 197, zeroToSixty: "7.5", topSpeed: 149, imageUrl: P(17233277), location: "London — Canary Wharf",
    },
    {
      categoryId: catId["suv-4x4"], make: "Range Rover", model: "Autobiography P530", slug: "range-rover-autobiography",
      year: 2024, tagline: "The ultimate all-terrain statement.",
      description: "P530 V8, extended wheelbase, SV Bespoke Command seats and a studio-grade Meridian signature system. Finished in Giola Green — our most requested configuration.",
      dailyRate: "540.00", deposit: "2000.00", transmission: "Automatic", fuelType: "Petrol", seats: 5, doors: 5,
      powerBhp: 530, zeroToSixty: "4.6", topSpeed: 155, imageUrl: P(4639907), featured: true, location: "London — Mayfair Flagship",
    },
    {
      categoryId: catId["suv-4x4"], make: "Range Rover", model: "Sport SV Edition One", slug: "range-rover-sport-sv",
      year: 2024, tagline: "The fastest Range Rover ever built.",
      description: "Handcrafted BMW-sourced 4.4 twin-turbo V8 in SV specification: 626 bhp, carbon accents, and a soundtrack tuned by Range Rover's own engineers.",
      dailyRate: "610.00", deposit: "2000.00", transmission: "Automatic", fuelType: "Petrol", seats: 5, doors: 5,
      powerBhp: 626, zeroToSixty: "3.6", topSpeed: 180, imageUrl: P(14471686), location: "London — Mayfair Flagship",
    },
  ];
  const insertedVehicles = await db.insert(vehicles).values(fleet).returning();
  const veh = Object.fromEntries(insertedVehicles.map((v) => [v.slug, v])) as Record<string, (typeof insertedVehicles)[number]>;

  // ── Features & galleries (stock photography of comparable specification) ──
  const INT_LEATHER = P(18198200, 1400);
  const INT_DASH = P(12959473, 1400);
  const INT_WHEEL = P(31779519, 1400);
  const INT_RED = P(34243853, 1400);
  const DETAIL_LIGHT = P(39280825, 1400);
  const DETAIL_GARAGE = P(17792976, 1400);
  const DETAIL_NIGHT = P(17716166, 1400);
  const spec: Record<string, { features: string[]; gallery: string[] }> = {
    "porsche-911-carrera-4s": { features: ["Sport Chrono Package", "PASM sport suspension", "Burmester® high-end surround", "Sports seats Plus, 18-way", "GT Silver Metallic over black leather"], gallery: [INT_DASH, INT_WHEEL] },
    "amg-gt-63-s": { features: ["AMG Performance 4MATIC+", "Rear-axle steering", "AMG TRACK PACE telemetry", "Burmester® 3D surround", "Nappa leather with diamond quilting"], gallery: [INT_RED, INT_DASH] },
    "ferrari-roma": { features: ["Assetto Fiorano package", "8-speed DCT, F1-derived", "Manettino drive modes", "Scuderia shields", "Frau beige leather, custom stitching"], gallery: [INT_LEATHER, DETAIL_LIGHT] },
    "aston-martin-db5-vantage": { features: ["Matching-numbers Vantage spec", "Overdrive manual gearbox", "Full bare-metal respray, 2024", "Original tool kit & owner's book", "Curator handover briefing included"], gallery: [INT_LEATHER, DETAIL_GARAGE] },
    "lamborghini-miura-sv": { features: ["Matching-numbers SV spec", "Original service book", "Discreet tracking system", "Curator-accompanied first outing", "Concours-level Arancio Miura paint"], gallery: [INT_DASH, DETAIL_NIGHT] },
    "maybach-s680-pullman": { features: ["Executive rear lounge seating", "Motorised privacy partition", "Champagne flute set & cooler", "Individual rear cinema screens", "Executive tables in fine wood"], gallery: [INT_LEATHER, INT_DASH] },
    "mercedes-s580e": { features: ["40-mile electric range", "Executive rear seat package", "Active road-noise cancellation", "Burmester® 4D surround", "Open-pore walnut trim"], gallery: [INT_DASH, INT_WHEEL] },
    "bmw-760i-m-sport": { features: ["Executive Pack with rear theatre", "Merino leather in Tartufo", "31-speaker Bowers & Wilkins", "Rear-seat entertainment", "Crystal iDrive controls"], gallery: [INT_WHEEL, INT_DASH] },
    "mercedes-e220d": { features: ["AMG Line exterior", "MBUX navigation with AI", "Multibeam LED headlamps", "Wireless charging & CarPlay", "Ambient lighting, 64 colours"], gallery: [INT_DASH, INT_LEATHER] },
    "range-rover-autobiography": { features: ["SV Bespoke Command seats", "Meridian Signature sound", "Executive class rear seats", "All-terrain progress control", "Giola Green over Windsor leather"], gallery: [INT_LEATHER, INT_DASH] },
    "range-rover-sport-sv": { features: ["SV-tuned 626 bhp V8", "Carbon-ceramic braking", "Carbon fibre exterior pack", "Signature SV badging", "Sports exhaust with active valves"], gallery: [INT_WHEEL, DETAIL_GARAGE] },
  };
  for (const [slug, s] of Object.entries(spec)) {
    if (!veh[slug]) continue;
    await db.update(vehicles).set({ features: s.features, gallery: s.gallery }).where(eq(vehicles.slug, slug));
  }

  // ── Extras ─────────────────────────────────────────────────────────────
  const insertedExtras = await db
    .insert(extras)
    .values([
      { name: "Additional driver", slug: "additional-driver", description: "Second named driver, fully insured, added to the rental agreement.", pricePerDay: "18.00" },
      { name: "Child seat", slug: "child-seat", description: "Britax ISOFIX child seat, fitted and safety-checked before handover.", pricePerDay: "12.00" },
      { name: "Zero-excess insurance", slug: "zero-excess", description: "Reduces your damage excess to £0 for the full hire period.", pricePerDay: "35.00" },
      { name: "Chauffeur service", slug: "chauffeur", description: "Professional chauffeur for up to 10 hours per day — discretion guaranteed.", pricePerDay: "65.00" },
      { name: "5G Wi-Fi hotspot", slug: "wifi-hotspot", description: "In-car 5G hotspot with unlimited data for the hire duration.", pricePerDay: "9.00" },
      { name: "Delivery & collection", slug: "delivery", description: "Door-to-door vehicle delivery and collection anywhere in Greater London.", priceFlat: "60.00" },
    ])
    .returning();

  // ── Promo codes ────────────────────────────────────────────────────────
  await db.insert(promoCodes).values([
    { code: "AURELIA10", description: "10% off any hire over one day", percentOff: 10 },
    { code: "WELCOME15", description: "15% welcome gift for new members", percentOff: 15 },
  ]);

  // ── Bookings for the demo customer ─────────────────────────────────────
  const now = Date.now();
  const DAY = 86_400_000;
  const at = (offsetDays: number, hour: number) => {
    const d = new Date(now + offsetDays * DAY);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const pickup1 = at(6, 10);
  const return1 = at(9, 18);
  const sub1 = Math.round(Number(veh["porsche-911-carrera-4s"].dailyRate) * 100) * 3;
  const [booking1] = await db
    .insert(bookings)
    .values({
      reference: "AUR-7F3K", userId: customer.id, vehicleId: veh["porsche-911-carrera-4s"].id,
      pickupLocation: "London — Mayfair Flagship", returnLocation: "London — Mayfair Flagship",
      pickupAt: pickup1, returnAt: return1, status: "confirmed",
      dailyRate: veh["porsche-911-carrera-4s"].dailyRate, days: 3,
      subtotal: (sub1 / 100).toFixed(2), extrasTotal: "105.00", discountTotal: "0.00",
      total: ((sub1 + 10500) / 100).toFixed(2), depositAmount: veh["porsche-911-carrera-4s"].deposit,
    })
    .returning();
  const zeroExcess = insertedExtras.find((e) => e.slug === "zero-excess")!;
  await db.insert(bookingExtras).values({ bookingId: booking1.id, extraId: zeroExcess.id, priceEach: "35.00", quantity: 3 });
  await db.insert(payments).values({
    bookingId: booking1.id, amount: booking1.total, method: "card", status: "succeeded",
    cardLast4: "4242", transactionRef: "TXN-SEED-0001",
  });

  const pickup2 = at(-32, 10);
  const return2 = at(-29, 17);
  const sub2 = Number(veh["range-rover-autobiography"].dailyRate) * 3;
  const [booking2] = await db
    .insert(bookings)
    .values({
      reference: "AUR-4M9Q", userId: customer.id, vehicleId: veh["range-rover-autobiography"].id,
      pickupLocation: "London — Mayfair Flagship", returnLocation: "London — Canary Wharf",
      pickupAt: pickup2, returnAt: return2, status: "completed",
      dailyRate: veh["range-rover-autobiography"].dailyRate, days: 3,
      subtotal: sub2.toFixed(2), extrasTotal: "0.00", discountTotal: "162.00",
      total: (sub2 - 162).toFixed(2), depositAmount: veh["range-rover-autobiography"].deposit, promoCode: "AURELIA10",
    })
    .returning();
  await db.insert(payments).values({
    bookingId: booking2.id, amount: booking2.total, method: "card", status: "succeeded",
    cardLast4: "4242", transactionRef: "TXN-SEED-0002",
  });

  const [booking3] = await db
    .insert(bookings)
    .values({
      reference: "AUR-9Q2D", userId: customer.id, vehicleId: veh["ferrari-roma"].id,
      pickupLocation: "London — Mayfair Flagship", returnLocation: "London — Mayfair Flagship",
      pickupAt: at(-12, 10), returnAt: at(-10, 12), status: "cancelled",
      dailyRate: veh["ferrari-roma"].dailyRate, days: 3,
      subtotal: (Number(veh["ferrari-roma"].dailyRate) * 3).toFixed(2), extrasTotal: "0.00", discountTotal: "0.00",
      total: (Number(veh["ferrari-roma"].dailyRate) * 3).toFixed(2), depositAmount: veh["ferrari-roma"].deposit,
      cancelReason: "Flight schedule changed — cancelled by customer", refundedAmount: (Number(veh["ferrari-roma"].dailyRate) * 3).toFixed(2),
    })
    .returning();
  await db.insert(payments).values({
    bookingId: booking3.id, amount: booking3.total, method: "card", status: "refunded",
    cardLast4: "4242", transactionRef: "TXN-SEED-0003",
  });

  // ── Reviews (approved) ──────────────────────────────────────────────────
  const reviewSeeds = [
    { slug: "porsche-911-carrera-4s", user: reviewer1, rating: 5, title: "Faultless delivery, faultless car", body: "Handover at our Mayfair office was immaculate — full briefing, spotless Carrera, 45% fuel and a full tank on return. This is how motoring should be arranged.", daysAgo: 9 },
    { slug: "porsche-911-carrera-4s", user: reviewer2, rating: 5, title: "Worth every penny", body: "The 4S over Welsh mountain roads is a religious experience. Aurelia's zero-excess cover meant I simply enjoyed it.", daysAgo: 26 },
    { slug: "ferrari-roma", user: reviewer1, rating: 5, title: "The dolce vita, delivered", body: "Ferrari delivered a Roma for my anniversary — handover with champagne outside our hotel. Unforgettable and flawlessly executed.", daysAgo: 41 },
    { slug: "range-rover-autobiography", user: reviewer2, rating: 4, title: "Immense, with one caveat", body: "Superb refinement and the widest first-class cabin I have used. The Giola Green looks even better in person. Only caveat: it turns heads everywhere — bring sunglasses.", daysAgo: 14 },
    { slug: "maybach-s680-pullman", user: reviewer1, rating: 5, title: "A rolling boardroom", body: "Used the Pullman for three days of investor meetings. The motorised doors and rear lounge are worth every moment of the hire.", daysAgo: 60 },
    { slug: "mercedes-e220d", user: reviewer2, rating: 5, title: "The perfect week", body: "Executive motoring without compromise. Account settlement made repeat hires effortless — highly recommended for business use.", daysAgo: 75 },
    { slug: "aston-martin-db5-vantage", user: customer, rating: 5, title: "Time travel, chauffeur-free", body: "Drove the DB5 down to the coast for the weekend. The briefing, the car, the route suggestions — all extraordinary. Booking my third date now.", daysAgo: 120 },
  ];
  for (const r of reviewSeeds) {
    await db.insert(reviews).values({
      vehicleId: veh[r.slug].id, userId: r.user.id, rating: r.rating, title: r.title, body: r.body,
      approved: true, createdAt: new Date(now - r.daysAgo * DAY),
    });
  }

  // ── Notifications for the demo customer ────────────────────────────────
  await db.insert(notifications).values([
    { userId: customer.id, title: "Booking AUR-7F3K confirmed", body: "Your Porsche 911 Carrera 4S is reserved for collection on " + pickup1.toLocaleDateString("en-GB", { day: "numeric", month: "long" }) + ". Deposit due at handover." },
    { userId: customer.id, title: "Deposit reminder", body: "Please bring a valid driving licence and payment card matching the rental agreement name." },
  ]);

  console.log(`Seeded ${insertedCats.length} categories, ${insertedVehicles.length} vehicles, ${insertedExtras.length} extras.`);
  console.log("Demo accounts: admin@aureliamotors.co.uk / Admin123!  ·  james.whitmore@example.com / Customer123!");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
