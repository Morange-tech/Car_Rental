import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const staticRoutes = ["", "/fleet", "/services", "/about", "/contact", "/faq", "/terms", "/privacy"].map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  try {
    const fleet = await db.select({ slug: vehicles.slug }).from(vehicles).where(eq(vehicles.available, true));
    return [...staticRoutes, ...fleet.map((v) => ({ url: `${base}/fleet/${v.slug}`, lastModified: new Date(), changeFrequency: "daily" as const, priority: 0.8 }))];
  } catch {
    return staticRoutes;
  }
}
