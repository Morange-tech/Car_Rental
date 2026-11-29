import type { Metadata } from "next";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { VehicleForm } from "@/components/admin/vehicle-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Add vehicle", robots: { index: false } };

export default async function NewVehiclePage() {
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));

  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Fleet register</p>
      <h2 className="mb-4 mt-1 font-display text-2xl text-alabaster">Add a vehicle</h2>
      <VehicleForm
        mode="create"
        categories={cats}
        initial={{
          make: "", model: "", slug: "", year: new Date().getFullYear(), categoryId: "",
          tagline: "", description: "", dailyRate: "350.00", deposit: "1500.00",
          transmission: "Automatic", fuelType: "Petrol", seats: 4, doors: 4, powerBhp: 300,
          zeroToSixty: "", topSpeed: "", imageUrl: "", gallery: "", features: "",
          location: "London — Mayfair Flagship",
          featured: false, available: true,
        }}
      />
    </div>
  );
}
