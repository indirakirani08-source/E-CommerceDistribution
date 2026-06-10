import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import DashboardUser from "@/components/user/DashboardUser";

export default async function HomePage() {
  const supabase = await createClient();

  // Ambil auth user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Kalau belum login → langsung tampil dashboard user
  if (!user) {
    return <DashboardUser />;
  }

  // Ambil profile user
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("account_type, role")
    .eq("id", user.id)
    .single();

  // Jika query gagal → fallback ke dashboard user
  if (error || !profile) {
    return <DashboardUser />;
  }

  // Cek admin internal
  const isAdmin =
    profile.account_type === "internal" &&
    profile.role === "admin";

  // Redirect admin
  if (isAdmin) {
    redirect("/admin");
  }

  return <DashboardUser />;
}