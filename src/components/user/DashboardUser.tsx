"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Boxes,
  MonitorCloud,
  AlertCircle,
  ShoppingCart,
  Minus,
  Plus,
  Loader2,
  ArrowUpDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { createClient } from "@/lib/supabase/client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

// Menambahkan selling_price dan is_default pada tipe data varian
type ProductVariant = {
  id: string;
  sku: string;
  barcode: string;
  color: string | null;
  size: string | null;
  skin_type: string | null;
  selling_price: number | null; 
  is_default: boolean;          
};

// Menambahkan variant_id pada tipe data stock
type InventoryStock = {
  qty: number;
  variant_id: string | null;
};

type Product = {
  id: string;
  name: string;
  brands: {
    name: string;
  } | null;
  slug: string;
  type: "barang" | "jasa";
  base_price: number;
  thumbnail_url: string | null;
  product_categories: {
    id: string;
    name: string;
    slug: string;
  } | null;
  product_variants: ProductVariant[];
  inventory_stocks: InventoryStock[];
  created_at?: string;
};

type CategoryFromDB = {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
};

export default function DashboardPage() {
  const supabase = createClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q")?.toLowerCase() || "";

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [categories, setCategories] = useState<CategoryFromDB[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [cartLoadingId, setCartLoadingId] = useState<string | null>(null);

  const [userLevel, setUserLevel] = useState<string>("regular");

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState<boolean>(false);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState<number>(1);

  const [sortBy, setSortBy] = useState<string>("LATEST");
  const [isSortOpen, setIsSortOpen] = useState<boolean>(false);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2000);
  };

  // Menghitung harga aktif dengan mendukung harga spesifik milik varian jika ada
  const hitungHargaAktif = (item: Product, variant?: ProductVariant | null) => {
    const basePrice = variant?.selling_price 
      ? Number(variant.selling_price) 
      : (item.base_price ?? 0);
      
    switch (userLevel) {
      case "vip":
        return basePrice * 0.85;
      case "reseller":
        return basePrice * 0.9;
      case "silver":
        return basePrice * 0.95;
      default:
        return basePrice;
    }
  };

  const sortedAndFilteredItems = products
  .filter((item) => {
    const brandName = item.brands?.name || "";

    const searchableText = `
      ${item.name}
      ${brandName}
      ${item.product_categories?.name || ""}
    `.toLowerCase();

    const matchesSearch = searchableText.includes(searchQuery);

    if (!matchesSearch) return false;

    if (selectedCategory === "ALL") return true;
    // if (selectedCategory === "PRODUK_FISIK") return item.type === "barang";
    // if (selectedCategory === "LAYANAN_JASA") return item.type === "jasa";

    return item.product_categories?.id === selectedCategory;
  })
    .sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : 0;
      const timeB = b.created_at ? new Date(b.created_at).getTime() : 0;

      if (sortBy === "LATEST") {
        return timeB - timeA;
      }
      if (sortBy === "OLDEST") {
        return timeA - timeB;
      }
      return 0;
    });

  const getProductImageUrl = (path: string | null) => {
    if (!path) return "/placeholder-product.webp";
    if (path.startsWith("http")) return path;

    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(path);

    return data.publicUrl;
  };

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setIsLoading(true);
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("level")
            .eq("id", session.user.id)
            .single();

          if (profile?.level) setUserLevel(profile.level);
        }

        await Promise.all([fetchCategories(), fetchProducts()]);
      } catch (error) {
        console.error("Gagal memuat data dashboard:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  async function fetchCategories() {
    const { data, error } = await supabase
      .from("product_categories")
      .select("id, name, slug, is_active")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      console.error("Error Fetch Categories:", error);
      return;
    }
    setCategories(data || []);
  }

  async function fetchProducts() {
    const { data, error } = await supabase
      .from("products")
      .select(
        `
        *,
        brands (name),
        product_categories (id, name, slug),
        product_variants (id, sku, barcode, color, size, skin_type, selling_price, is_default),
        inventory_stocks (qty, variant_id)
      `,
      )
      .eq("is_active", true);

    if (error) {
      console.error("Error Fetch Products:", error);
      return;
    }
    setProducts((data as Product[]) || []);
  }

  const handleCartClick = (e: React.MouseEvent, item: Product) => {
    e.stopPropagation();
    
    // Filter varian riil 
    const visibleVariants = item.product_variants?.filter((v) => !v.is_default) ?? [];

    if (visibleVariants.length === 0) {
      // Jika TIDAK ADA variasi riil, langsung tambahkan ke keranjang 
      tambahKeKeranjangDatabase(item.id, null, 1);
    } else {
      // Jika ADA variasi riil, buka penyesuaian Sheet
      setActiveProduct(item);
      
      // Pilih varian pertama yang aktif secara default
      const initialVariant = item.product_variants.find((v) => !v.is_default) ?? item.product_variants[0];
      setSelectedVariant(initialVariant);
      setQuantity(1);
      setIsSheetOpen(true);
    }
  };

    useEffect(() => {
  if (!searchQuery) {
    setIsSearching(false);
    return;
  }

  setIsSearching(true);

  const timer = setTimeout(() => {
    setIsSearching(false);
  }, 300);

  return () => clearTimeout(timer);
}, [searchQuery]);

  const tambahKeKeranjangDatabase = async (
    productId: string,
    variantId: string | null,
    qty: number,
  ) => {
    try {
      setCartLoadingId(productId);
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        alert("Silakan login terlebih dahulu");
        router.push("/login");
        return;
      }

      let { data: cart } = await supabase
        .from("carts")
        .select("id")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (!cart) {
        const { data: newCart, error: cartError } = await supabase
          .from("carts")
          .insert({ user_id: session.user.id })
          .select("id")
          .single();

        if (cartError) throw cartError;
        cart = newCart;
      }

      let existingQuery = supabase
        .from("cart_items")
        .select("id, qty")
        .eq("cart_id", cart.id)
        .eq("product_id", productId);

      if (variantId) {
        existingQuery = existingQuery.eq("variant_id", variantId);
      } else {
        existingQuery = existingQuery.is("variant_id", null);
      }

      const { data: existingItem, error: existingError } =
        await existingQuery.maybeSingle();
      if (existingError) throw existingError;

      if (existingItem) {
        const { error: updateError } = await supabase
          .from("cart_items")
          .update({ qty: existingItem.qty + qty })
          .eq("id", existingItem.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("cart_items")
          .insert({
            cart_id: cart.id,
            product_id: productId,
            variant_id: variantId,
            qty: qty,
          });

        if (insertError) throw insertError;
      }

      showToast("Produk berhasil dimasukkan ke keranjang");
      setIsSheetOpen(false);
    } catch (error) {
      console.error("Gagal menambahkan ke keranjang", error);
      showToast("Terjadi kesalahan sistem, silakan coba lagi.", "error");
    } finally {
      setCartLoadingId(null);
    }
  };

  // ── LOGIKA SINKRONISASI STOK & HARGA AKTIF DI DALAM SHEET (Mendukung Varian) ──
  const visibleVariantsActiveProduct = activeProduct?.product_variants?.filter((v) => !v.is_default) ?? [];

  const currentStockActiveProduct = (() => {
    if (!activeProduct) return 0;
    if (activeProduct.type === "jasa") return 9999;

    // Jika memiliki variasi riil dan varian sedang dipilih, hitung stok berdasarkan variant_id
    if (visibleVariantsActiveProduct.length > 0 && selectedVariant) {
      return activeProduct.inventory_stocks
        ?.filter((stock) => stock.variant_id === selectedVariant.id)
        .reduce((total, stock) => total + stock.qty, 0) ?? 0;
    }

    // Jika produk non-varian / tunggal, akumulasi total stoknya
    return activeProduct.inventory_stocks?.reduce((total, stock) => total + stock.qty, 0) ?? 0;
  })();

  const hargaTampilActiveProduct = activeProduct
    ? hitungHargaAktif(activeProduct, selectedVariant)
    : 0;

  const isOutOfStockActiveProduct = activeProduct?.type === "barang" && currentStockActiveProduct === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-500">
      
      {/* BARIS UTAMA ATAS */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between border-b border-zinc-100 pb-4 dark:border-zinc-800">
        <div className="flex gap-1.5 overflow-x-auto w-full md:w-auto pb-1 no-scrollbar">
          <Button
            variant={selectedCategory === "ALL" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory("ALL")}
            className={`text-xs rounded-full px-4 shrink-0 ${
              selectedCategory === "ALL"
                ? "bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-50 dark:hover:bg-zinc-200 dark:text-zinc-900"
                : "text-zinc-600 dark:text-zinc-400"
            }`}
          >
            Semua
          </Button>

          {categories.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className={`text-xs rounded-full px-4 shrink-0 ${
                selectedCategory === cat.id
                  ? "bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-zinc-50 dark:hover:bg-zinc-200 dark:text-zinc-900"
                  : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              {cat.name}
            </Button>
          ))}
        </div>

        {/* Sorting Dropdown */}
        <div className="relative flex items-center gap-2 w-full md:w-auto justify-end shrink-0 z-20">
          <div className="relative inline-block text-left w-full md:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="w-full md:w-auto rounded-full px-4 h-8 text-xs font-medium border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-950 flex items-center justify-between gap-2 shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                <span className="text-zinc-400 font-normal">Urutan:</span>
                <span>
                  {sortBy === "LATEST" && "Terbaru"}
                  {sortBy === "OLDEST" && "Terlama"}
                </span>
              </div>
              <svg
                className={`h-3 w-3 text-zinc-400 transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </Button>

            {isSortOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setIsSortOpen(false)} />
                <div className="absolute right-0 mt-1.5 w-44 rounded-md border border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg p-1 z-20 animate-in fade-in slide-in-from-top-1 duration-100">
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("LATEST");
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-sm transition-colors ${
                      sortBy === "LATEST"
                        ? "bg-zinc-100 dark:bg-zinc-900 font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                    }`}
                  >
                    Terbaru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSortBy("OLDEST");
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-sm transition-colors ${
                      sortBy === "OLDEST"
                        ? "bg-zinc-100 dark:bg-zinc-900 font-medium text-emerald-600 dark:text-emerald-400"
                        : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                    }`}
                  >
                    Terlama
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {isLoading || isSearching ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : sortedAndFilteredItems.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-md border-zinc-200 dark:border-zinc-800">
          <AlertCircle className="mx-auto h-8 w-8 text-zinc-400 mb-2" />
          <p className="text-sm text-zinc-500">
            {searchQuery
              ? `Produk dengan kata kunci "${searchQuery}" tidak ditemukan.`
              : "Produk tidak tersedia untuk kategori ini."}
          </p>
        </div>
      ) : (
        <TooltipProvider>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {sortedAndFilteredItems.map((item) => {
              const totalStok = item.inventory_stocks?.reduce((total, stock) => total + stock.qty, 0) ?? 0;
              const hargaTampil = hitungHargaAktif(item);
              const brandText = item.brands?.name || "";
              const productTitle = brandText ? `${brandText} ${item.name}` : item.name;
              const isOutOfStock = item.type === "barang" && totalStok === 0;

              return (
                <Card
                  key={item.slug}
                  onClick={() => router.push(`/products/${item.slug}`)}
                  className="group relative flex flex-col overflow-hidden rounded-sm border border-zinc-100 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 cursor-pointer p-0"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-zinc-50 dark:bg-zinc-900">
                    <img
                      src={getProductImageUrl(item.thumbnail_url)}
                      alt={item.name}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-102"
                    />

                    {item.product_categories && (
                      <Badge className="absolute left-1.5 top-1.5 bg-zinc-950/70 text-white backdrop-blur-sm text-[9px] py-0.5 px-1.5 font-normal border-none z-10 gap-1 rounded-none">
                        {item.type === "barang" ? (
                          <Boxes className="h-2.5 w-2.5" />
                        ) : (
                          <MonitorCloud className="h-2.5 w-2.5" />
                        )}
                        {item.product_categories.name}
                      </Badge>
                    )}

                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center z-10">
                        <span className="bg-zinc-900/90 text-white text-[10px] font-bold px-2 py-1 rounded-sm uppercase tracking-wider">
                          Habis
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 flex flex-col flex-1 justify-between gap-1.5">
                    <div className="space-y-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <h3 className="text-xs font-medium text-zinc-800 dark:text-zinc-200 line-clamp-2 group-hover:text-emerald-600 transition-colors leading-normal h-8 overflow-hidden">
                            {productTitle}
                          </h3>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-[250px] text-xs bg-zinc-900 text-white p-2">
                          <p>{productTitle}</p>
                        </TooltipContent>
                      </Tooltip>

                      <div className="flex items-center text-[10px] text-zinc-500 dark:text-zinc-400 min-h-[14px]">
                        {item.type === "barang" ? (
                          <span>Stok: {totalStok === 0 ? "Habis" : `${totalStok} pcs`}</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/30 px-1 rounded-sm">
                            Layanan Jasa
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-auto pt-1.5 border-t border-zinc-50 dark:border-zinc-900/50 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs sm:text-[14px] font-bold text-emerald-600 dark:text-emerald-400">
                          Rp {hargaTampil.toLocaleString("id-ID")}
                        </span>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={cartLoadingId === item.id || isOutOfStock}
                          className="h-7 w-7 rounded-sm border border-zinc-200 text-zinc-600 hover:text-emerald-600 hover:border-emerald-600 hover:bg-emerald-50 dark:border-zinc-800 dark:text-zinc-400 shrink-0 p-0"
                          onClick={(e) => handleCartClick(e, item)}
                        >
                          {cartLoadingId === item.id ? (
                            <span className="text-[10px] font-bold animate-pulse text-emerald-600">...</span>
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        disabled={cartLoadingId === item.id || isOutOfStock}
                        className="w-full h-7 text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-sm transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCartClick(e, item);
                        }}
                      >
                        Belanja Sekarang
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </TooltipProvider>
      )}

      {/* ── TOAST NOTIFICATION ── */}
      {toast && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div
            className={`flex flex-col items-center gap-3 rounded-2xl px-8 py-6 shadow-2xl text-white animate-in fade-in zoom-in-95 duration-200 ${
              toast.type === "success" ? "bg-emerald-600" : "bg-red-500"
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
              {toast.type === "success" ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <AlertCircle className="h-7 w-7" />
              )}
            </div>
            <span className="text-sm font-semibold text-center">{toast.message}</span>
          </div>
        </div>
      )}

      {/* ── SHEET BOTTOM: Pilih Varian ── */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-xl overflow-y-auto max-h-[85vh] border-x border-t border-zinc-200 dark:border-zinc-800 p-0 max-w-lg mx-auto w-full"
        >
          {activeProduct && (
            <div className="mx-auto max-w-lg w-full pb-6 pt-3 px-5">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />

              {/* ── Header: Info Ter-sinkronisasi ── */}
              <SheetHeader className="text-left p-0 mb-4">
                <div className="flex gap-3.5">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md bg-zinc-100 dark:bg-zinc-800">
                    <img
                      src={getProductImageUrl(activeProduct.thumbnail_url)}
                      alt={activeProduct.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <SheetTitle className="text-sm font-bold text-zinc-900 dark:text-zinc-50 leading-snug line-clamp-2">
                      {activeProduct.brands?.name && <span>{activeProduct.brands.name} </span>}
                      {activeProduct.name}
                    </SheetTitle>
                    <SheetDescription className="sr-only">
                      Pilih varian produk sebelum dimasukkan ke keranjang.
                    </SheetDescription>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      {/* PERBAIKAN: Harga berubah dinamis sesuai variant aktif */}
                      <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                        Rp {hargaTampilActiveProduct.toLocaleString("id-ID")}
                      </span>
                      {/* PERBAIKAN: Stok berubah dinamis sesuai variant aktif */}
                      <span className="text-[10px] text-zinc-400">
                        {activeProduct.type === "barang"
                          ? `Stok Varian: ${currentStockActiveProduct} pcs`
                          : "Tersedia"}
                      </span>
                    </div>
                  </div>
                </div>
              </SheetHeader>

              {/* ── Pilihan Variasi (Hanya memunculkan non-default) ── */}
              {visibleVariantsActiveProduct.length > 0 && (
                <div className="space-y-2 mb-4">
                  <h4 className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    Pilihan Variasi
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {visibleVariantsActiveProduct.map((variant) => {
                      const label = [variant.color, variant.size, variant.skin_type]
                        .filter(Boolean)
                        .join(" / ");
                      const isSelected = selectedVariant?.id === variant.id;

                      return (
                        <button
                          key={variant.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(variant);
                            setQuantity(1);
                          }}
                          className={`rounded-sm border px-2.5 py-1.5 text-xs transition-all ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 font-medium shadow-sm"
                              : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
                          }`}
                        >
                          {label || variant.sku}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Jumlah / Stepper ── */}
              <div className="flex items-center justify-between border-t border-zinc-100 dark:border-zinc-800 pt-3 mb-4">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">Jumlah</span>
                <div className="flex items-center rounded-sm border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
                  <button
                    type="button"
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    disabled={quantity <= 1 || isOutOfStockActiveProduct}
                    className="flex h-8 w-8 items-center justify-center text-zinc-500 transition-colors hover:bg-zinc-50 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-10 text-center text-xs font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                    {isOutOfStockActiveProduct ? 0 : quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((prev) => prev + 1)}
                    disabled={
                      isOutOfStockActiveProduct ||
                      (activeProduct.type === "barang" && quantity >= currentStockActiveProduct)
                    }
                    className="flex h-8 w-8 items-center justify-center text-zinc-500 transition-colors hover:bg-zinc-50 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* ── Subtotal + Tombol Aksi ── */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-md bg-zinc-50 px-3 py-2.5 dark:bg-zinc-900/60 border border-zinc-100 dark:border-zinc-800">
                  <span className="text-xs text-zinc-500">Subtotal</span>
                  <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    Rp {(hargaTampilActiveProduct * quantity).toLocaleString("id-ID")}
                  </span>
                </div>

                {/* PERBAIKAN: Tombol disabled otomatis jika stok varian aktif = 0 */}
                <Button
                  type="button"
                  onClick={() => {
                    if (activeProduct) {
                      tambahKeKeranjangDatabase(
                        activeProduct.id,
                        selectedVariant?.id || null,
                        quantity,
                      );
                    }
                  }}
                  disabled={
                    cartLoadingId === activeProduct.id ||
                    isOutOfStockActiveProduct ||
                    (activeProduct.type === "barang" && quantity > currentStockActiveProduct)
                  }
                  className="w-full h-10 gap-2 rounded-sm bg-emerald-600 font-semibold text-sm text-white hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-700"
                >
                  {cartLoadingId === activeProduct.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShoppingCart className="h-4 w-4" />
                  )}
                  {isOutOfStockActiveProduct ? "Stok Varian Habis" : "Tambah ke Keranjang"}
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="border border-zinc-100 dark:border-zinc-800 rounded-sm overflow-hidden p-0 bg-white dark:bg-zinc-950 space-y-2 pb-2.5">
      <div className="relative aspect-square overflow-hidden bg-zinc-100 dark:bg-zinc-900">
        <Skeleton className="h-full w-full rounded-none" />
      </div>
      <div className="px-2.5 space-y-2">
        <Skeleton className="h-3.5 w-11/12 rounded-sm" />
        <Skeleton className="h-3 w-1/2 rounded-sm" />
        <div className="flex justify-between items-center pt-1">
          <Skeleton className="h-4 w-16 rounded-sm" />
          <Skeleton className="h-7 w-7 rounded-sm" />
        </div>
      </div>
    </div>
  );
}