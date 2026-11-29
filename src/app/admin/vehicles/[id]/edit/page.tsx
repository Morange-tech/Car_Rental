import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, vehicles } from "@/db/schema";
import { VehicleForm } from "@/components/admin/vehicle-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit vehicle", robots: { index: false } };

export default async function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  if (!vehicle) notFound();
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));

  return (
    <div>
      <p className="text-[0.62rem] uppercase tracking-[0.25em] text-champagne">Fleet register</p>
      <h2 className="mb-4 mt-1 font-display text-2xl text-alabaster">{vehicle.make} {vehicle.model}</h2>
      <VehicleForm
        mode="edit"
        categories={cats}
        initial={{
          id: vehicle.id,
          make: vehicle.make,
          model: vehicle.model,
          slug: vehicle.slug,
          year: vehicle.year,
          categoryId: vehicle.categoryId,
          tagline: vehicle.tagline ?? "",
          description: vehicle.description ?? "",
          dailyRate: vehicle.dailyRate,
          deposit: vehicle.deposit,
          transmission: vehicle.transmission,
          fuelType: vehicle.fuelType,
          seats: vehicle.seats,
          doors: vehicle.doors,
          powerBhp: vehicle.powerBhp,
          zeroToSixty: vehicle.zeroToSixty ?? "",
          topSpeed: vehicle.topSpeed != null ? String(vehicle.topSpeed) : "",
          imageUrl: vehicle.imageUrl,
          gallery: (vehicle.gallery ?? []).join("\n"),
          features: (vehicle.features ?? []).join("\n"),
          location: vehicle.location,
          featured: vehicle.featured,
          available: vehicle.available,
        }}
      />
    </div>
  );
}
