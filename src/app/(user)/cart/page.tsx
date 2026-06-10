"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Loader2,
  ChevronLeft,
  AlertTriangle,
  PackageOpen,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";

interface CartItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  qty: number;
  products: {
    name: string;
    base_price: number;
    thumbnail_url: string | null;
  };
  product_variants: {
    color: string | null;
    size: string | null;
    skin_type: string | null;
    selling_price: number | null;
    is_default?: boolean;
  } | null;
}

export default function CartPage() {
  const supabase = createClient();
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [deleteModal, setDeleteModal] = useState<{
    isOpen: boolean;
    itemId: string | null;
  }>({
    isOpen: false,
    itemId: null,
  });

  useEffect(() => {
    fetchCartData();
  }, []);

  const fetchCartData = async () => {
    setIsLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("carts")
        .select(
          `
          id,
          cart_items (
            id,
            product_id,
            variant_id,
            qty,
            products (name, base_price, thumbnail_url),
            product_variants (color, size, skin_type, selling_price, is_default)
          )
        `,
        )
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (error) {
        console.error("Supabase Error Detail:", error.message);
        throw error;
      }

      if (data && data.cart_items) {
        setCartItems(data.cart_items as unknown as CartItem[]);
      } else {
        setCartItems([]);
      }
    } catch (error) {
      console.error("Gagal mengambil data keranjang:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (
    itemId: string,
    currentQty: number,
    delta: number,
  ) => {
    const newQty = currentQty + delta;
    if (newQty < 1) return;

    setIsUpdating(itemId);
    try {
      const { error } = await supabase
        .from("cart_items")
        .update({ qty: newQty, updated_at: new Date().toISOString() })
        .eq("id", itemId);

      if (error) throw error;

      setCartItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, qty: newQty } : item,
        ),
      );
    } catch (error) {
      console.error("Gagal mengubah kuantitas:", error);
    } finally {
      setIsUpdating(null);
    }
  };

  const confirmDeleteItem = (itemId: string) => {
    setDeleteModal({ isOpen: true, itemId });
  };

  const deleteItem = async () => {
    const itemId = deleteModal.itemId;
    if (!itemId) return;

    setDeleteModal({ isOpen: false, itemId: null });
    setIsUpdating(itemId);
    try {
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", itemId);

      if (error) throw error;

      setCartItems((prev) => prev.filter((item) => item.id !== itemId));
      setSelectedItems((prev) => prev.filter((id) => id !== itemId));
    } catch (error) {
      console.error("Gagal menghapus produk:", error);
    } finally {
      setIsUpdating(null);
    }
  };

  const toggleSelect = (itemId: string) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId],
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === cartItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(cartItems.map((item) => item.id));
    }
  };

  const calculateTotal = () => {
    return cartItems
      .filter((item) => selectedItems.includes(item.id))
      .reduce((total, item) => {
        const price = Number(
          item.product_variants?.selling_price ||
            item.products?.base_price ||
            0,
        );
        return total + price * item.qty;
      }, 0);
  };

  const getProductImageUrl = (path: string | null) => {
    if (!path) return "/placeholder-product.webp";
    if (path.startsWith("http")) return path;

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);

    return data.publicUrl;
  };

  //  LOADING STATE 
  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 py-8 px-4">
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-5 w-36 rounded-md" />
          <Skeleton className="h-8 w-52 rounded-md" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex gap-4 p-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800"
                >
                  <Skeleton className="h-20 w-20 rounded-lg shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4 rounded" />
                    <Skeleton className="h-3 w-1/3 rounded" />
                    <Skeleton className="h-5 w-24 rounded" />
                  </div>
                </div>
              ))}
            </div>
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  const allSelected =
    cartItems.length > 0 && selectedItems.length === cartItems.length;
  const someSelected =
    selectedItems.length > 0 && selectedItems.length < cartItems.length;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* STICKY HEADER MOBILE */}
      <div className="sticky top-0 z-30 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b border-zinc-100 dark:border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="p-1.5 -ml-1.5 rounded-lg text-zinc-500 hover:text-emerald-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          aria-label="Kembali"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2 flex-1">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          <h1 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            Keranjang Belanja
          </h1>
          {cartItems.length > 0 && (
            <span className="ml-1 text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 px-2 py-0.5 rounded-full">
              {cartItems.length}
            </span>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 py-5 pb-36 lg:pb-8 space-y-5">
        {/* KOSONG */}
        {cartItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="p-5 bg-zinc-100 dark:bg-zinc-800 rounded-full">
              <PackageOpen className="h-10 w-10 text-zinc-400 dark:text-zinc-500" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold text-zinc-800 dark:text-zinc-200">
                Keranjangmu masih kosong
              </p>
              <p className="text-sm text-zinc-500">
                Yuk, cari produk impianmu dan tambahkan ke sini!
              </p>
            </div>
            <Button
              onClick={() => router.push("/")}
              className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl px-6"
            >
              Mulai Belanja
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            {/* DAFTAR PRODUK */}
            <div className="lg:col-span-2 space-y-3">
              {/* Select All */}
              <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 px-4 py-3 rounded-xl border border-zinc-100 dark:border-zinc-800">
                <Checkbox
                  id="selectAll"
                  checked={allSelected}
                  data-indeterminate={someSelected}
                  onCheckedChange={toggleSelectAll}
                  className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />
                <label
                  htmlFor="selectAll"
                  className="text-sm font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer select-none flex-1"
                >
                  Pilih Semua
                </label>
                <span className="text-xs text-zinc-400">
                  {cartItems.length} produk
                </span>
              </div>

              {/* Cart Items */}
              {cartItems.map((item) => {
                const itemPrice = Number(
                  item.product_variants?.selling_price ||
                    item.products?.base_price ||
                    0,
                );
                const variantLabel = [
                  item.product_variants?.color,
                  item.product_variants?.size,
                  item.product_variants?.skin_type,
                ]
                  .filter(Boolean)
                  .join(" · ");

                const isItemLoading = isUpdating === item.id;
                const isSelected = selectedItems.includes(item.id);

                return (
                  <div
                    key={item.id}
                    className={`bg-white dark:bg-zinc-900 rounded-xl border transition-colors ${
                      isSelected
                        ? "border-emerald-300 dark:border-emerald-700 shadow-sm shadow-emerald-100 dark:shadow-none"
                        : "border-zinc-100 dark:border-zinc-800"
                    } ${isItemLoading ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-start gap-3 p-3">
                      {/* Checkbox */}
                      <div className="pt-1 shrink-0">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelect(item.id)}
                          className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                        />
                      </div>

                      {/* Gambar */}
                      <div className="h-20 w-20 shrink-0 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-800">
                        <img
                          src={getProductImageUrl(
                            item.products?.thumbnail_url ?? null,
                          )}
                          alt={item.products?.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              "/placeholder-product.webp";
                          }}
                        />
                      </div>

                      {/* Info Produk */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50 line-clamp-2 leading-snug">
                          {item.products?.name}
                        </p>
                        {variantLabel && (
                          <span className="inline-block bg-zinc-100 text-zinc-500 text-[10px] font-medium px-2 py-0.5 rounded-md dark:bg-zinc-800 dark:text-zinc-400">
                            {variantLabel}
                          </span>
                        )}
                        <p className="text-emerald-600 dark:text-emerald-400 font-bold text-sm pt-0.5">
                          Rp{itemPrice.toLocaleString("id-ID")}
                        </p>

                        {/* Qty + Hapus */}
                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 overflow-hidden">
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.qty, -1)
                              }
                              disabled={item.qty <= 1 || isItemLoading}
                              className="flex h-8 w-8 items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-9 text-center text-xs font-bold text-zinc-800 dark:text-zinc-100 tabular-nums">
                              {isItemLoading ? (
                                <Loader2 className="h-3 w-3 animate-spin mx-auto text-emerald-600" />
                              ) : (
                                item.qty
                              )}
                            </span>
                            <button
                              onClick={() =>
                                updateQuantity(item.id, item.qty, 1)
                              }
                              disabled={isItemLoading}
                              className="flex h-8 w-8 items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-30 transition-colors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            onClick={() => confirmDeleteItem(item.id)}
                            disabled={isItemLoading}
                            className="flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors disabled:opacity-30 px-2 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop */}
            <div className="hidden lg:block sticky top-24 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 p-5 space-y-4 shadow-sm">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                Ringkasan Belanja
              </h2>
              <div className="space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
                <div className="flex justify-between">
                  <span>Dipilih</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {selectedItems.length} produk
                  </span>
                </div>
                <div className="flex justify-between border-t border-dashed border-zinc-200 dark:border-zinc-700 pt-3">
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    Total
                  </span>
                  <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                    Rp{calculateTotal().toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <Button
                disabled={selectedItems.length === 0}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl py-5 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400"
                onClick={() => {
                  const params = new URLSearchParams({
                    items: selectedItems.join(","),
                  });
                  router.push(`/checkout?${params.toString()}`);
                }}
              >
                Checkout ({selectedItems.length})
              </Button>
            </div>

            {/* Mobile */}
            <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
              <div className="flex items-center gap-4 max-w-5xl mx-auto">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-zinc-400 leading-tight">
                    {selectedItems.length > 0
                      ? `${selectedItems.length} produk dipilih`
                      : "Belum ada yang dipilih"}
                  </p>
                  <p className="text-base font-black text-emerald-600 dark:text-emerald-400 leading-tight truncate">
                    Rp{calculateTotal().toLocaleString("id-ID")}
                  </p>
                </div>
                <Button
                  disabled={selectedItems.length === 0}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl px-6 py-5 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-400 text-sm"
                  onClick={() => {
                    const params = new URLSearchParams({
                      items: selectedItems.join(","),
                    });
                    router.push(`/checkout?${params.toString()}`);
                  }}
                >
                  Checkout ({selectedItems.length})
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL KONFIRMASI HAPUS  */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-sm rounded-2xl border border-zinc-100 dark:border-zinc-800 p-6 shadow-xl animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 space-y-5">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/50 rounded-xl text-rose-600 dark:text-rose-400 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                  Hapus dari keranjang?
                </h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  Produk ini akan dihapus dari keranjang. Kamu bisa tambahkan
                  lagi nanti dari halaman produk.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setDeleteModal({ isOpen: false, itemId: null })}
                className="flex-1 rounded-xl text-sm font-medium border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300"
              >
                Batal
              </Button>
              <Button
                onClick={deleteItem}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold"
              >
                Hapus
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
