import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForm } from "@/components/dashboard/profile-form";

export const metadata: Metadata = { title: "My profile", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser("/dashboard/profile");

  return (
    <div>
      <p className="eyebrow">Membership</p>
      <h1 className="mt-1.5 font-display text-3xl font-medium tracking-tight text-alabaster">My profile</h1>
      <p className="mt-1 text-sm text-alabaster/55">These details appear on your rental agreements and handover sheets.</p>
      <div className="mt-6">
        <ProfileForm
          initial={{
            firstName: user.firstName,
            lastName: user.lastName,
            phone: user.phone ?? "",
            licenseNumber: user.licenseNumber ?? "",
            email: user.email,
          }}
        />
      </div>
    </div>
  );
}
