"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import UserProfile from "@/components/user/profile/UserProfile";

export interface UserData {
  id: string;
  full_name: string;
  email: string | null;
  phone_number: string | null;
  avatar_url: string | null;
  level: "konsumen" | "reseller" | "sub_agen" | "agen" | "distributor";
  status: "active" | "inactive" | "suspended";
  account_type: "internal" | "external";
  role: "admin" | "distributor" | "agen" | "sub_agen" | "reseller" | "konsumen";
  brand_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export default function Page() {
  const supabase = createClient();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        console.error("User belum login:", authError);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select(
          "id, full_name, email, phone_number, avatar_url, level, status, account_type, role, created_at, updated_at",
        )
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Gagal mengambil data profil:", error);
      }

      if (data) {
        setUserData(data as UserData);
      }
    } catch (err) {
      console.error("Error unhandled:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          <p className="text-muted-foreground text-sm font-medium text-gray-500">Memuat profil Anda...</p>
        </div>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4 text-center">
        <div className="max-w-sm bg-red-50 border border-red-200 rounded-2xl p-6">
          <p className="text-red-800 font-semibold text-sm">Profil Tidak Ditemukan</p>
          <p className="text-red-600 text-xs mt-1">Silakan coba muat ulang halaman atau hubungi tim bantuan jika masalah berlanjut.</p>
        </div>
      </div>
    );
  }

  return <UserProfile data={userData} setData={setUserData} />;
}