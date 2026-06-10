"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Minus,
  Plus,
  ChevronLeft,
  Loader2,
  ShieldCheck,
  Truck,
  RefreshCw,
  ShoppingBag,
  Play,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";
import { createClient } from "@/lib/supabase/client";

type ProductImage = {
  id: string;
  image_url: string;
  sort_order: number;
};

type ProductVideo = {
  id: string;
  video_url: string;
};

type ProductVariant = {
  id: string;
  barcode: string;
  color: string | null;
  size: string | null;
  skin_type: string | null;
  selling_price: number | null;
  is_default: boolean;
};

type InventoryStock = {
  qty: number;
  variant_id: string | null;
};

type Product = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  type: "barang" | "jasa";
  category: string;
  base_price: number;
  thumbnail_url: string | null;

  product_images: ProductImage[];
  product_videos: ProductVideo[];

  product_variants: ProductVariant[];
  inventory_stocks: InventoryStock[];
  brands : { name: string } | null;
};

interface DetailProdukProps {
  productSlug: string;
}

export default function DetailProduk({ productSlug }: DetailProdukProps) {
  const supabase = createClient();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCartLoading, setIsCartLoading] = useState(false);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [dialogApi, setDialogApi] = useState<CarouselApi>();

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    fetchProductDetail();
  }, [productSlug]);

  const fetchProductDetail = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("products")
        .select(`
          *,
          product_variants (
            id,
            barcode,
            color,
            size,
            skin_type,
            selling_price,
            is_default
          ),
          inventory_stocks (
            qty,
            variant_id
          ),
          product_images (
            id,
            image_url,
            sort_order
          ),
          product_videos (
            id,
            video_url
          ),
          brands (
            name
          )
        `)
        .eq("slug", productSlug);

      if (error) throw error;
      if (!data || data.length === 0) return;

      const fetchedProduct = data[0] as Product;
      setProduct(fetchedProduct);

      // Cari varian default atau varian pertama jika ada variasi riil
      if (fetchedProduct.product_variants?.length > 0) {
        const defaultVariant =
          fetchedProduct.product_variants.find((v) => v.is_default) ??
          fetchedProduct.product_variants[0];
        setSelectedVariant(defaultVariant);
      }
    } catch (error) {
      console.error("Gagal memuat detail produk:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Menghitung stok aktif (Mendukung Produk Varian maupun Produk Tunggal/Non-Varian)
  const currentStock = (() => {
    if (!product) return 0;
    if (product.type === "jasa") return 9999; // Jasa diasumsikan selalu tersedia

    const hasRealVariants = product.product_variants?.filter((v) => !v.is_default).length > 0;

    if (hasRealVariants && selectedVariant) {
      return product.inventory_stocks
        ?.filter((stock) => stock.variant_id === selectedVariant.id)
        .reduce((total, stock) => total + stock.qty, 0) ?? 0;
    }

    // Jika produk tidak punya varian riil, ambil stok yang variant_id nya null atau total akumulasi
    return product.inventory_stocks?.reduce((total, stock) => total + stock.qty, 0) ?? 0;
  })();

  // Menentukan harga aktif (Mendukung Produk Varian maupun Produk Tunggal/Non-Varian)
  const currentPrice = selectedVariant?.selling_price
    ? Number(selectedVariant.selling_price)
    : product?.base_price ?? 0;

  const visibleVariants = product?.product_variants?.filter((variant) => !variant.is_default) ?? [];

  const executeAddToCart = async (): Promise<boolean> => {
    if (!product) return false;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      showToast("Silakan login terlebih dahulu", "error");
      router.push("/login");
      return false;
    }

    const userId = session.user.id;

    // Ambil atau buat cart id baru
    let { data: cart, error: cartError } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (cartError) throw cartError;

    if (!cart) {
      const { data: newCart, error: createCartError } = await supabase
        .from("carts")
        .insert({ user_id: userId })
        .select("id")
        .single();

      if (createCartError) throw createCartError;
      cart = newCart;
    }

    // Gunakan variant_id hanya jika produk memiliki variasi riil
    const variantId = visibleVariants.length > 0 ? selectedVariant?.id : null;

    let existingQuery = supabase
      .from("cart_items")
      .select("id, qty")
      .eq("cart_id", cart.id)
      .eq("product_id", product.id);

    if (variantId) {
      existingQuery = existingQuery.eq("variant_id", variantId);
    } else {
      existingQuery = existingQuery.is("variant_id", null);
    }

    const { data: existingItem, error: existingError } = await existingQuery.maybeSingle();
    if (existingError) throw existingError;

    if (existingItem) {
      const newQty = existingItem.qty + quantity;
      if (product.type === "barang" && newQty > currentStock) {
        showToast(`Jumlah melebihi stok tersedia (${currentStock})`, "error");
        return false;
      }

      const { error: updateError } = await supabase
        .from("cart_items")
        .update({ qty: newQty, updated_at: new Date().toISOString() })
        .eq("id", existingItem.id);

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from("cart_items")
        .insert({
          cart_id: cart.id,
          product_id: product.id,
          variant_id: variantId,
          qty: quantity,
        });

      if (insertError) throw insertError;
    }
    return true;
  };

  const handleAddToCart = async () => {
    setIsCartLoading(true);
    try {
      const success = await executeAddToCart();
      if (success) showToast("Produk berhasil dimasukkan ke keranjang");
    } catch (error) {
      console.error(error);
      showToast("Terjadi kesalahan sistem", "error");
    } finally {
      setIsCartLoading(false);
    }
  };

  const handleBuyNow = async () => {
    setIsCheckoutLoading(true);
    try {
      const success = await executeAddToCart();
      if (success) {
        router.push("/cart"); // Redirect langsung ke halaman keranjang/checkout untuk UX instan
      }
    } catch (error) {
      console.error(error);
      showToast("Terjadi kesalahan saat memproses pembelian", "error");
    } finally {
      setIsCheckoutLoading(false);
    }
  };

  const getImageUrl = (path: string) => {
    const { data } = supabase.storage
      .from("product-images")
      .getPublicUrl(path);

    return data.publicUrl;
  };

  const getVideoUrl = (path: string) => {
    const { data } = supabase.storage
      .from("product-videos")
      .getPublicUrl(path);

    return data.publicUrl;
  };

  /** Deteksi MIME type video berdasarkan ekstensi file */
  const getVideoMimeType = (url: string): string => {
    const ext = url.split(".").pop()?.toLowerCase().split("?")[0] || "";
    const mimeMap: Record<string, string> = {
      mp4: "video/mp4",
      webm: "video/webm",
      ogg: "video/ogg",
      ogv: "video/ogg",
      mov: "video/quicktime",
    };
    return mimeMap[ext] || "video/mp4";
  };

  // ── Sinkronisasi index carousel utama ──
  useEffect(() => {
    if (!carouselApi) return;

    const onSelect = () => {
      setActiveMediaIndex(carouselApi.selectedScrollSnap());
    };

    carouselApi.on("select", onSelect);
    onSelect(); // set index awal

    return () => {
      carouselApi.off("select", onSelect);
    };
  }, [carouselApi]);

  // ── Sinkronisasi index carousel dialog ──
  useEffect(() => {
    if (!dialogApi) return;

    const onSelect = () => {
      setActiveMediaIndex(dialogApi.selectedScrollSnap());
    };

    dialogApi.on("select", onSelect);

    return () => {
      dialogApi.off("select", onSelect);
    };
  }, [dialogApi]);

  // ── Loading ──
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="space-y-3 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600" />
          <p className="text-sm text-zinc-500">Memuat detail produk...</p>
        </div>
      </div>
    );
  }

  // ── Not Found ──
  if (!product) {
    return (
      <div className="space-y-4 py-16 text-center">
        <p className="text-zinc-500">Produk tidak ditemukan</p>
        <Button variant="outline" onClick={() => router.back()}>
          Kembali
        </Button>
      </div>
    );
  }

  const isOutOfStock = product.type === "barang" && currentStock === 0;

  // ── Bangun daftar media (deduplikasi cover vs product_images[0]) ──
  const mediaItems = [
    // Cover / thumbnail selalu ditampilkan pertama
    ...(product.thumbnail_url
      ? [{
          type: "image" as const,
          url: getImageUrl(product.thumbnail_url),
        }]
      : []),

    // Product images — filter yang sama persis dengan thumbnail agar tidak duplikat
    ...(product.product_images
      ?.filter((img) => img.image_url !== product.thumbnail_url)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((img) => ({
        type: "image" as const,
        url: getImageUrl(img.image_url),
      })) ?? []),

    // Product videos
    ...(product.product_videos?.map((video) => ({
      type: "video" as const,
      url: getVideoUrl(video.video_url),
    })) ?? []),
  ];

  // Media yang sedang aktif (untuk dialog preview)
  const activeMedia = mediaItems[activeMediaIndex];

  return (
    <div className="bg-zinc-100 dark:bg-zinc-950 min-h-screen pb-20 md:pb-6">
      <div className="mx-auto max-w-5xl">

        {/* ─── BARIS ATAS: Tombol Kembali ─── */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1 px-4 py-3 text-sm text-zinc-500 transition-colors hover:text-emerald-600 dark:text-zinc-400"
        >
          <ChevronLeft className="h-4 w-4" />
          Kembali
        </button>

        {/* ─── KARTU UTAMA: Gambar + Info Produk ─── */}
        <div className="bg-white dark:bg-zinc-900 shadow-sm">

          {/* Layout 2 kolom (desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-[420px_1fr] lg:grid-cols-[480px_1fr]">

            {/* ── Kolom Kiri: Carousel Gambar Produk ── */}
            <div className="relative bg-zinc-50 dark:bg-zinc-800">
              <Carousel
                opts={{ loop: true }}
                setApi={setCarouselApi}
                className="w-full"
              >
                <CarouselContent className="-ml-0">
                  {mediaItems.map((item, index) => (
                    <CarouselItem
                      key={index}
                      className="pl-0"
                    >
                      <div className="relative aspect-square">
                        {item.type === "image" ? (
                          <img
                            src={item.url}
                            alt={product.name}
                            className="h-full w-full object-cover cursor-zoom-in"
                            onClick={() => setIsImageOpen(true)}
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center bg-black">
                            <video
                              key={item.url}
                              controls
                              preload="metadata"
                              playsInline
                              className="max-h-full max-w-full object-contain"
                            >
                              <source
                                src={item.url}
                                type={getVideoMimeType(item.url)}
                              />
                              Browser Anda tidak mendukung video.
                            </video>
                          </div>
                        )}
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                <CarouselPrevious className="left-2 bg-white/80 border-none shadow-md hover:bg-white dark:bg-zinc-800/80 dark:hover:bg-zinc-800" />
                <CarouselNext className="right-2 bg-white/80 border-none shadow-md hover:bg-white dark:bg-zinc-800/80 dark:hover:bg-zinc-800" />
              </Carousel>

              {/* ── Thumbnail Preview Strip ── */}
              {mediaItems.length > 1 && (
                <div className="flex gap-1.5 px-3 pb-3 bg-zinc-50 dark:bg-zinc-800 overflow-x-auto scrollbar-none">
                  {mediaItems.map((item, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => carouselApi?.scrollTo(index)}
                      className={`relative flex-shrink-0 w-14 h-14 rounded-sm overflow-hidden border-2 transition-all ${
                        activeMediaIndex === index
                          ? "border-emerald-600 opacity-100 ring-1 ring-emerald-600"
                          : "border-transparent opacity-50 hover:opacity-80"
                      }`}
                    >
                      {item.type === "image" ? (
                        <img
                          src={item.url}
                          alt={`Preview ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full w-full bg-zinc-700">
                          <Play className="h-4 w-4 text-white fill-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── Kolom Kanan: Info Produk ── */}
            <div className="flex flex-col">

              {/* Strip Harga (Shopee-style: background warna brand) */}
              <div className="bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-4 dark:from-emerald-700 dark:to-emerald-600">
                <p className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
                  Rp {currentPrice.toLocaleString("id-ID")}
                </p>
                {product.type === "barang" && currentStock > 0 && (
                  <p className="mt-0.5 text-xs text-emerald-100">
                    Stok tersedia: {currentStock} Pcs
                  </p>
                )}
              </div>

              {/* Konten Info */}
              <div className="flex flex-1 flex-col gap-0">

                {/* Judul & Meta */}
                <div className="px-5 pt-4 pb-3">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    {product.category && (
                      <Badge variant="secondary" className="text-[10px] font-medium rounded-sm">
                        {product.category}
                      </Badge>
                    )}
                    {product.brands?.name && (
                      <Badge variant="outline" className="text-[10px] font-medium rounded-sm">
                        {product.brands.name}
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-base font-semibold leading-snug text-zinc-900 dark:text-zinc-50 md:text-lg lg:text-xl">
                    {product.name}
                  </h1>
                </div>

                {/* Pemilihan Varian */}
                {visibleVariants.length > 0 && (
                  <div className="border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
                    <p className="mb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">Variasi</p>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleVariants.map((variant) => {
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
                            className={`rounded-sm border px-3 py-1.5 text-xs transition-all ${
                              isSelected
                                ? "border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 font-medium shadow-sm"
                                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Jumlah / Stepper */}
                <div className="border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Jumlah</span>
                    {product.type === "jasa" && (
                      <span className="rounded-sm bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                        Siap Dipesan
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center gap-4">
                    <div className="inline-flex items-center rounded-sm border border-zinc-200 dark:border-zinc-700">
                      <button
                        type="button"
                        onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                        disabled={quantity <= 1 || isOutOfStock}
                        className="flex h-8 w-8 items-center justify-center text-zinc-500 transition-colors hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-10 text-center text-xs font-bold tabular-nums text-zinc-800 dark:text-zinc-200">
                        {isOutOfStock ? 0 : quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((prev) => prev + 1)}
                        disabled={isOutOfStock || (product.type === "barang" && quantity >= currentStock)}
                        className="flex h-8 w-8 items-center justify-center text-zinc-500 transition-colors hover:bg-zinc-100 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {product.type === "barang" && (
                      <span className="text-[11px] text-zinc-400">
                        {currentStock === 0
                          ? <span className="font-medium text-red-500">Stok Habis</span>
                          : <span>Tersisa <b className="text-zinc-600 dark:text-zinc-300">{currentStock}</b> pcs</span>
                        }
                      </span>
                    )}
                  </div>
                </div>

                {/* Tombol Aksi (Desktop — tersembunyi di mobile) */}
                <div className="hidden md:flex items-center gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddToCart}
                    disabled={isCartLoading || isCheckoutLoading || isOutOfStock}
                    className="h-10 gap-2 rounded-sm border-emerald-600 px-5 font-semibold text-emerald-600 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
                  >
                    {isCartLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShoppingCart className="h-4 w-4" />
                    )}
                    Masukkan Keranjang
                  </Button>
                  <Button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isCartLoading || isCheckoutLoading || isOutOfStock}
                    className="h-10 flex-1 gap-2 rounded-sm bg-emerald-600 font-bold text-white hover:bg-emerald-700 disabled:bg-zinc-300 dark:bg-emerald-600 dark:hover:bg-emerald-700 dark:disabled:bg-zinc-800"
                  >
                    {isCheckoutLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ShoppingBag className="h-4 w-4" />
                    )}
                    {isOutOfStock ? "Stok Habis" : "Beli Sekarang"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ─── KARTU DESKRIPSI PRODUK ─── */}
        <div className="mt-3 bg-white p-5 shadow-sm dark:bg-zinc-900">
          <h3 className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200 uppercase tracking-wide">
            Deskripsi Produk
          </h3>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {product.description || "Tidak ada rincian deskripsi untuk produk ini."}
          </div>
        </div>

        {/* ─── DIALOG PREVIEW: Carousel Gambar / Video ─── */}
        <Dialog open={isImageOpen} onOpenChange={setIsImageOpen}>
          <DialogContent
            showCloseButton={false}
            className="w-auto max-w-lg border-none bg-transparent p-0 shadow-none sm:max-w-lg [&>button]:hidden"
          >
            <DialogTitle className="sr-only">
              Preview Gambar Produk
            </DialogTitle>
            <DialogClose asChild>
              <button className="absolute -top-10 right-0 rounded-full bg-white/80 p-1.5 text-zinc-600 transition-colors hover:bg-white hover:text-zinc-900 dark:bg-zinc-800/80 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </DialogClose>

            <div className="relative">
              <Carousel
                opts={{ loop: true, startIndex: activeMediaIndex }}
                setApi={setDialogApi}
                className="w-full"
              >
                <CarouselContent className="-ml-0">
                  {mediaItems.map((item, index) => (
                    <CarouselItem key={index} className="pl-0">
                      <div className="overflow-hidden rounded-md bg-zinc-900 flex items-center justify-center min-h-[200px] max-h-[75vh]">
                        {item.type === "image" ? (
                          <img
                            src={item.url}
                            alt={`${product.name} ${index + 1}`}
                            className="max-h-[75vh] w-auto max-w-full object-contain"
                          />
                        ) : (
                          <video
                            controls
                            preload="metadata"
                            playsInline
                            autoPlay
                            className="max-h-[75vh] w-auto max-w-full object-contain"
                          >
                            <source
                              src={item.url}
                              type={getVideoMimeType(item.url)}
                            />
                          </video>
                        )}
                      </div>
                    </CarouselItem>
                  ))}
                </CarouselContent>

                {mediaItems.length > 1 && (
                  <>
                    <CarouselPrevious className="left-2 bg-white/80 border-none shadow-md hover:bg-white dark:bg-zinc-800/80 dark:hover:bg-zinc-800" />
                    <CarouselNext className="right-2 bg-white/80 border-none shadow-md hover:bg-white dark:bg-zinc-800/80 dark:hover:bg-zinc-800" />
                  </>
                )}
              </Carousel>

              {/* Indikator halaman */}
              {mediaItems.length > 1 && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                  {activeMediaIndex + 1} / {mediaItems.length}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* ─── STICKY BOTTOM BAR (Mobile Only — Shopee-style) ─── */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-0 border-t border-zinc-200 bg-white px-4 py-2.5 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] md:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <Button
            type="button"
            variant="outline"
            onClick={handleAddToCart}
            disabled={isCartLoading || isCheckoutLoading || isOutOfStock}
            className="h-9 gap-1.5 rounded-sm border-emerald-600 px-3 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 dark:border-emerald-500 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
          >
            {isCartLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
          </Button>
          <Button
            type="button"
            onClick={handleBuyNow}
            disabled={isCartLoading || isCheckoutLoading || isOutOfStock}
            className="ml-2 h-9 flex-1 gap-1.5 rounded-sm bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 disabled:bg-zinc-300 dark:bg-emerald-600 dark:hover:bg-emerald-700 dark:disabled:bg-zinc-800"
          >
            {isCheckoutLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            {isOutOfStock ? "Stok Habis" : "Beli Sekarang"}
          </Button>
        </div>
      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toast && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center pointer-events-none">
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
    </div>
  );
}
