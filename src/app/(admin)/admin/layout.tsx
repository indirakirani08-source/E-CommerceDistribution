import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("account_type, role")
    .eq("id", user.id)
    .single();

  const isAdmin =
    profile?.account_type === "internal" &&
    profile?.role === "admin";

  if (!isAdmin) {
    redirect("/unauthorized");
  }

  return <AdminShell>{children}</AdminShell>;
}
