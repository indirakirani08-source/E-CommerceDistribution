import { createClient } from "@/lib/supabase/server";

export default async function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile = null;
  let cartCount = 0;

  if (user) {
    const profileResult = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    profile = profileResult.data;

    const cartResult = await supabase
      .from("cart_items")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id);

    cartCount = cartResult.count ?? 0;
  }

  return (
    <>
      {children}
    </>
  );
}