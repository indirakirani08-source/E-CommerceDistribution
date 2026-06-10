"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Search,
  ShoppingCart,
  Menu,
  X,
  LogOut,
  Store,
  User,
  MapPinHouse,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function Navbar() {
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [isOpen, setIsOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [debounceQuery, setDebounceQuery] = useState("");

  // Fungsi untuk membersihkan pencarian
  const handleClearSearch = () => {
  setSearchQuery("");
  setDebounceQuery("");

  const params = new URLSearchParams(searchParams.toString());
  params.delete("q");

  router.replace(`${pathname}?${params.toString()}`, {
    scroll: false,
  });
};

  // Menggunakan useCallback agar fungsi stabil dan tidak memicu re-render di useEffect
  const fetchCartCount = useCallback(async (userId: string) => {
    if (!userId) return;
    try {
      // Ambil id cart milik user aktif
      const { data: cart } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (!cart) {
        setCartCount(0);
        return;
      }

      // Hitung total item unik di dalam cart_items secara akurat
      const { count, error } = await supabase
        .from("cart_items")
        .select("*", { count: "exact", head: true })
        .eq("cart_id", cart.id);

      if (!error && count !== null) {
        setCartCount(count);
      }
    } catch (error) {
      console.error("Gagal memuat jumlah keranjang:", error);
    }
  }, [supabase]);

  // Efek samping untuk Debounce pencarian
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounceQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
  const params = new URLSearchParams(searchParams.toString());

  if (debounceQuery.trim()) {
    params.set("q", debounceQuery);
  } else {
    params.delete("q");
  }

  router.replace(`${pathname}?${params.toString()}`, {
    scroll: false,
  });
}, [debounceQuery]);

  // 1. Efek Samping Mengelola Session & Auth State
  useEffect(() => {
    const getInitialSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setSession(session);
      
      if (session?.user) {
        await fetchCartCount(session.user.id);
      }
      setLoading(false);
    };

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, currentSession) => {
      setSession(currentSession);
      if (currentSession?.user) {
        fetchCartCount(currentSession.user.id);
      } else {
        setCartCount(0);
      }
      
      // Hanya refresh router jika user baru saja login/logout, jangan setiap saat
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        router.refresh();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabase, router, fetchCartCount]);

  // 2. Efek Samping Listener Realtime Supabase untuk Tabel cart_items
  useEffect(() => {
    // Pastikan user id tersedia sebelum membuat channel realtime
    const userId = session?.user?.id;
    if (!userId) {
      setCartCount(0);
      return;
    }

    // Melakukan sinkronisasi data secara realtime jika ada insert/update/delete di table cart_items
    const channel = supabase
      .channel("realtime-cart-changes")
      .on(
        "postgres_changes",
        {
          event: "*", // Mendengarkan aksi INSERT, UPDATE, dan DELETE
          schema: "public",
          table: "cart_items",
        },
        () => {
          // Ketika ada perubahan data di DB, langsung hitung ulang tanpa refresh page
          fetchCartCount(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id, supabase, fetchCartCount]);

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      router.push("/");
    } catch (error: any) {
      console.error("Logout error:", error);
      alert("Gagal keluar akun. Silahkan coba lagi");
    }
  };

  const formatBadgeCount = (count: number) => {
    return count > 99 ? "99+" : count;
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white/95 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Logo Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <Store className="h-6 w-6 text-emerald-600" />
            <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              Candra<span className="text-emerald-600">Store</span>
            </span>
          </Link>

          {/* Search Bar Utama Desktop */}
          <div className="hidden max-w-md flex-1 md:block">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-zinc-400" />
              <Input
                type="text"
                placeholder="Cari Produk atau Jasa..."
                className="w-full pl-9 pr-10 h-10 rounded-full border border-zinc-200 bg-zinc-50/50 text-sm shadow-sm 
                            transition-all placeholder:text-zinc-400 focus-visible:outline-none focus-visible:ring-2 
                            focus-visible:ring-emerald-500 focus-visible:border-emerald-500 dark:border-zinc-800 dark:bg-zinc-900/50"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 p-1 rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Navigasi Menu Desktop */}
          <div className="hidden items-center gap-4 md:flex">
            <Link
              href="/"
              className="text-sm font-medium text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-500"
            >
              Beranda
            </Link>

            <Link
              href="/about"
              className="text-sm font-medium text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-500"
            >
              Tentang Kami
            </Link>

            <Link
              href="/profile/partnership"
              className="text-sm font-medium text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-500"
            >
              Kemitraan
            </Link>

            {/* BADGE DESKTOP */}
            <Link
              href="/cart"
              className="relative p-2 text-zinc-600 hover:text-emerald-600 dark:text-zinc-400 dark:hover:text-emerald-500"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white animate-in zoom-in-50">
                  {formatBadgeCount(cartCount)}
                </span>
              )}
            </Link>

            <span className="h-5 w-[1px] bg-zinc-200 dark:bg-zinc-800" />

            {/* CONDITIONAL RENDERING DESKTOP */}
            {!loading &&
              (session ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-full shrink-0 cursor-pointer"
                    >
                      <User className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48 mt-1">
                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link href="/profile" className="flex items-center w-full">
                        <User className="mr-2 h-4 w-4 text-zinc-500" />
                        <span>Profil Saya</span>
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuItem asChild className="cursor-pointer">
                      <Link href="/profile/address" className="flex items-center w-full">
                        <MapPinHouse className="mr-2 h-4 w-4 text-zinc-500" />
                        <span>Daftar Alamat</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="text-rose-600 focus:text-rose-600 dark:text-rose-400 dark:focus:text-rose-400 cursor-pointer"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Keluar</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/login">Masuk</Link>
                  </Button>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    asChild
                  >
                    <Link href="/register">Daftar</Link>
                  </Button>
                </div>
              ))}
          </div>

          {/* Hamburger Menu Icon & BADGE Mobile */}
          <div className="flex items-center md:hidden">
            <Link
              href="/cart"
              className="relative p-2 text-zinc-600 dark:text-zinc-400 mr-2"
            >
              <ShoppingCart className="h-6 w-6" />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                  {formatBadgeCount(cartCount)}
                </span>
              )}
            </Link>
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-zinc-600 dark:text-zinc-400 focus:outline-none"
            >
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MENU RESPONSIVE MOBILE */}
      {isOpen && (
        <div className="border-b border-zinc-200 bg-white px-4 py-4 dark:border-zinc-800 dark:bg-zinc-950 md:hidden animate-in slide-in-from-top-5 duration-200">
          <div className="space-y-3">
            <div className="relative w-full mb-4 flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-zinc-400" />
              <Input
                type="text"
                placeholder="Cari produk atau jasa..."
                className="pl-9 pr-10 w-full focus-visible:ring-emerald-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 p-1 rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Link
              href="/"
              className="block text-sm font-medium py-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600"
              onClick={() => setIsOpen(false)}
            >
              Beranda
            </Link>

            <Link
              href="/about"
              className="block text-sm font-medium py-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600"
              onClick={() => setIsOpen(false)}
            >
              Tentang Kami
            </Link>

            <Link
              href="/profile/partnership"
              className="block text-sm font-medium py-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600"
              onClick={() => setIsOpen(false)}
            >
              Kemitraan
            </Link>

            <hr className="border-zinc-200 dark:border-zinc-800" />

            {/* CONDITIONAL RENDERING MOBILE */}
            {!loading &&
              (session ? (
                <div className="space-y-3 pt-2">
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 text-sm font-medium py-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600"
                    onClick={() => setIsOpen(false)}
                  >
                    <User className="h-4 w-4" /> Pengaturan Profil
                  </Link>

                  <Link
                    href="/profile/address"
                    className="flex items-center gap-2 text-sm font-medium py-2 text-zinc-600 dark:text-zinc-400 hover:text-emerald-600"
                    onClick={() => setIsOpen(false)}
                  >
                    <MapPinHouse className="h-4 w-4" /> Daftar Alamat
                  </Link>

                  <Button
                    variant="destructive"
                    size="sm"
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white"
                    onClick={handleLogout}
                  >
                    <LogOut className="mr-2 h-4 w-4" /> Keluar
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    onClick={() => setIsOpen(false)}
                  >
                    <Link href="/login">Masuk</Link>
                  </Button>
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    asChild
                    onClick={() => setIsOpen(false)}
                  >
                    <Link href="/register">Daftar</Link>
                  </Button>
                </div>
              ))}
          </div>
        </div>
      )}
    </nav>
  );
}