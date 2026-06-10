"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Upload, Trash2, Plus, ChevronRight, ChevronLeft, 
  Layers, Package, Tag, FileText, Info, HelpCircle 
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";

// Mock Data untuk Dropdown Gudang & Kategori
const WAREHOUSES = ["Gudang Utama JKT", "Gudang Pembantu SUB", "Gudang Transit MLG"];
const EXISTING_CATEGORIES = ["Elektronik", "Pakaian Pria", "Pakaian Wanita", "Skincare", "Kesehatan"];
const PRICE_TIERS = ["Distributor", "Agen", "Sub Agen", "Reseller", "Konsumen"];

interface VariantGroup {
  name: string; // contoh: "SIZE" atau "WARNA"
  options: string[]; // contoh: ["37", "38"] atau ["HITAM", "MERAH"]
}

export default function AdminCreateProduct() {
  const router = useRouter();
  const [step, setStep] = useState(1); // Step 1: Info Utama, Step 2: Stok & Harga Tier

  // STATE FORM TAHAP 1
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [brand, setBrand] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [category, setCategory] = useState("");
  const [customCategory, setCustomCategory] = useState("");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [productType, setProductType] = useState<"barang" | "jasa">("barang");
  const [description, setDescription] = useState("");
  const [weight, setWeight] = useState("");
  const [status, setStatus] = useState(true);

  // Harga Global / Dasar (Jika Tanpa Varian)
  const [costPrice, setCostPrice] = useState("");
  const [basePrice, setBasePrice] = useState("");
  const [minimumPrice, setMinimumPrice] = useState("");
  const [globalWarehouse, setGlobalWarehouse] = useState(WAREHOUSES[0]);
  const [globalStock, setGlobalStock] = useState("");

  // State Varian
  const [hasVariants, setHasVariants] = useState(false);
  const [variantGroups, setVariantGroups] = useState<VariantGroup[]>([
    { name: "", options: [] }
  ]);
  const [currentOptionInputs, setCurrentOptionInputs] = useState<string[]>([""]);

  // STATE FORM TAHAP 2 (Kombinasi Stok & Harga Per Tier) 
  // Key format: "SIZE-37_WARNA-HITAM"
  const [variantData, setVariantData] = useState<Record<string, {
    stock: string;
    warehouse: string;
    prices: Record<string, string>; 
  }>>({});

  // Otomatis Generate Slug Hybrid dari Nama Produk
  useEffect(() => {
    if (!isSlugManual) {
      const generatedSlug = title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .trim();
      setSlug(generatedSlug);
    }
  }, [title, isSlugManual]);

  // Validasi & Preview Multi-Foto (Maks 3 gambar, masing-masing maks 2MB)
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (imagePreviews.length >= 3) {
      alert("Maksimal upload adalah 3 gambar.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran file terlalu besar! Maksimal batas ukuran foto adalah 2 MB.");
      e.target.value = "";
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Format file tidak didukung. Silakan upload file berupa foto/gambar (PNG, JPG, JPEG).");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreviews((prev) => [...prev, reader.result as string]);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Manajemen Struktur Input Varian
  const addVariantGroup = () => {
    if (variantGroups.length >= 2) {
      alert("Maksimal kombinasi varian adalah 2 tingkatan (Contoh: Ukuran & Warna)");
      return;
    }
    setVariantGroups([...variantGroups, { name: "", options: [] }]);
    setCurrentOptionInputs([...currentOptionInputs, ""]);
  };

  const removeVariantGroup = (index: number) => {
    const updated = [...variantGroups];
    updated.splice(index, 1);
    setVariantGroups(updated);
    
    const updatedInputs = [...currentOptionInputs];
    updatedInputs.splice(index, 1);
    setCurrentOptionInputs(updatedInputs);
  };

  const addOptionTag = (groupIndex: number) => {
    const value = currentOptionInputs[groupIndex].trim().toUpperCase();
    if (!value) return;

    if (variantGroups[groupIndex].options.includes(value)) {
      alert("Isi varian sudah terdaftar!");
      return;
    }

    const updated = [...variantGroups];
    updated[groupIndex].options.push(value);
    setVariantGroups(updated);

    const updatedInputs = [...currentOptionInputs];
    updatedInputs[groupIndex] = "";
    setCurrentOptionInputs(updatedInputs);
  };

  const removeOptionTag = (groupIndex: number, optIndex: number) => {
    const updated = [...variantGroups];
    updated[groupIndex].options.splice(optIndex, 1);
    setVariantGroups(updated);
  };

  // Generate Kombinasi Matriks Varian untuk Tahap 2
  const generateCombinations = () => {
    const validGroups = variantGroups.filter(g => g.name && g.options.length > 0);
    if (validGroups.length === 0) return [];

    let results: string[][] = [[]];
    for (let i = 0; i < validGroups.length; i++) {
      const currentGroup = validGroups[i];
      const temp: string[][] = [];
      for (let j = 0; j < results.length; j++) {
        for (let k = 0; k < currentGroup.options.length; k++) {
          temp.push([...results[j], `${currentGroup.name}: ${currentGroup.options[k]}`]);
        }
      }
      results = temp;
    }
    return results;
  };

  const combinations = generateCombinations();

  // Simpan data / Submit Akhir
  const handleSubmitAll = (e: React.FormEvent) => {
    e.preventDefault();
    
    const finalPayload = {
      title,
      slug,
      brand,
      category: isCustomCategory ? customCategory : category,
      productType,
      description,
      weight: Number(weight),
      status: status ? "active" : "draft",
      costPrice: Number(costPrice),
      basePrice: Number(basePrice),
      minimumPrice: Number(minimumPrice),
      hasVariants,
      ...(hasVariants ? { variantData } : { globalStock, globalWarehouse })
    };

    console.log("SENDING TO SUPABASE:", finalPayload);
    alert("Produk berhasil disimpan! Periksa log console untuk payload data.");
    router.push("/admin/products");
  };

  return (
    <div className="mx-auto max-w-5xl p-4 md:p-8 space-y-6 bg-zinc-50 dark:bg-zinc-950 min-h-screen text-zinc-900 dark:text-zinc-50">
      
      {/* Step Indicator Header */}
      <div className="flex items-center justify-between border-b pb-4 border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tambah Produk Baru</h1>
          <p className="text-sm text-zinc-500">Kelola dan publikasikan katalog barang ke sistem e-commerce.</p>
        </div>
        <div className="flex items-center gap-2 font-medium text-xs">
          <Badge variant={step === 1 ? "default" : "outline"} className={step === 1 ? "bg-emerald-600 text-white" : ""}>1. Informasi Produk</Badge>
          <ChevronRight className="h-3 w-3 text-zinc-400" />
          <Badge variant={step === 2 ? "default" : "outline"} className={step === 2 ? "bg-emerald-600 text-white" : ""}>2. Stok & Harga Tier</Badge>
        </div>
      </div>

      {/* STEP 1: FORM UTAMA */}
      {step === 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start animate-in fade-in duration-200">
          
          {/* Kolom Kiri: Upload Gambar Ter-aspek 1:1 */}
          <div className="space-y-4">
            <Card className="border-zinc-200 dark:border-zinc-800 shadow-sm bg-white dark:bg-zinc-900">
              <CardHeader>
                <CardTitle className="text-sm font-semibold uppercase tracking-wider text-zinc-500">Media Utama</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Foto Produk</Label>
                  <span className="text-[10px] font-medium text-zinc-400">{imagePreviews.length} / 3 Gambar</span>
                </div>

                {/* Grid Preview 3 Slot Gambar */}
                <div className="grid grid-cols-3 gap-2">
                  {/* Slot 1 — Cover (Wajib) */}
                  <div className="relative aspect-square rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 overflow-hidden group">
                    {imagePreviews[0] ? (
                      <>
                        <img src={imagePreviews[0]} alt="Cover" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                          <Button type="button" variant="destructive" size="sm" onClick={() => removeImage(0)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Badge className="absolute top-1 left-1 bg-emerald-600 text-white text-[8px] px-1 py-0 border-none">Cover</Badge>
                      </>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-full cursor-pointer p-2 text-center">
                        <Upload className="h-5 w-5 text-zinc-400 mb-1" />
                        <span className="text-[9px] font-semibold text-zinc-700 dark:text-zinc-300">Foto Cover</span>
                        <span className="text-[8px] text-emerald-600 font-medium mt-0.5">Wajib</span>
                        <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={handleImageChange} />
                      </label>
                    )}
                  </div>

                  {/* Slot 2 — Opsional */}
                  <div className="relative aspect-square rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 overflow-hidden group">
                    {imagePreviews[1] ? (
                      <>
                        <img src={imagePreviews[1]} alt="Gambar 2" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                          <Button type="button" variant="destructive" size="sm" onClick={() => removeImage(1)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Badge className="absolute top-1 left-1 bg-zinc-700 text-white text-[8px] px-1 py-0 border-none">Gambar 2</Badge>
                      </>
                    ) : (
                      <label className={`flex flex-col items-center justify-center w-full h-full cursor-pointer p-2 text-center ${imagePreviews.length < 1 ? "pointer-events-none opacity-40" : ""}`}>
                        <Upload className="h-5 w-5 text-zinc-400 mb-1" />
                        <span className="text-[9px] font-semibold text-zinc-700 dark:text-zinc-300">Gambar 2</span>
                        <span className="text-[8px] text-zinc-400 mt-0.5">Opsional</span>
                        {imagePreviews.length >= 1 && (
                          <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={handleImageChange} />
                        )}
                      </label>
                    )}
                  </div>

                  {/* Slot 3 — Opsional */}
                  <div className="relative aspect-square rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 overflow-hidden group">
                    {imagePreviews[2] ? (
                      <>
                        <img src={imagePreviews[2]} alt="Gambar 3" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition duration-200">
                          <Button type="button" variant="destructive" size="sm" onClick={() => removeImage(2)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Badge className="absolute top-1 left-1 bg-zinc-700 text-white text-[8px] px-1 py-0 border-none">Gambar 3</Badge>
                      </>
                    ) : (
                      <label className={`flex flex-col items-center justify-center w-full h-full cursor-pointer p-2 text-center ${imagePreviews.length < 2 ? "pointer-events-none opacity-40" : ""}`}>
                        <Upload className="h-5 w-5 text-zinc-400 mb-1" />
                        <span className="text-[9px] font-semibold text-zinc-700 dark:text-zinc-300">Gambar 3</span>
                        <span className="text-[8px] text-zinc-400 mt-0.5">Opsional</span>
                        {imagePreviews.length >= 2 && (
                          <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" onChange={handleImageChange} />
                        )}
                      </label>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-1.5 text-[11px] text-zinc-500 bg-zinc-100 dark:bg-zinc-800/50 p-2.5 rounded">
                  <Info className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <p>Gambar pertama menjadi cover produk. Gambar ke-2 dan ke-3 tampil di galeri carousel detail produk. Maks. 2 MB per file (PNG, JPG, JPEG, WEBP).</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="status" className="font-semibold cursor-pointer">Tampilkan ke Publik</Label>
                  <Switch id="status" checked={status} onCheckedChange={setStatus} className="data-[state=checked]:bg-emerald-600" />
                </div>
                <p className="text-[11px] text-zinc-400">Jika dinonaktifkan, produk hanya tersimpan sebagai draf internal admin.</p>
              </CardContent>
            </Card>
          </div>

          {/* Kolom Kanan: Detail Data Atribut */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <CardContent className="pt-6 space-y-4">
                
                {/* Brand & Nama */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="brand">Merek / Brand <span className="text-zinc-400 font-normal">(Opsional)</span></Label>
                    <Input id="brand" placeholder="Contoh: Nike, Wardah" value={brand} onChange={e => setBrand(e.target.value)} />
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="title">Nama Barang / Produk</Label>
                    <Input id="title" placeholder="Masukkan nama barang lengkap" value={title} onChange={e => setTitle(e.target.value)} required />
                  </div>
                </div>

                {/* Hybrid Slug Generator */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="slug">Tautan Kustom / Slug</Label>
                    <button 
                      type="button" 
                      onClick={() => setIsSlugManual(!isSlugManual)}
                      className="text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      {isSlugManual ? "🔒 Kunci Otomatis" : "✏️ Ubah Manual"}
                    </button>
                  </div>
                  <Input 
                    id="slug" 
                    placeholder="nama-produk-slug" 
                    value={slug} 
                    onChange={e => setSlug(e.target.value)} 
                    disabled={!isSlugManual} 
                    className="bg-zinc-50 disabled:opacity-70 dark:bg-zinc-950 font-mono text-xs text-zinc-600 dark:text-zinc-400"
                  />
                </div>

                {/* Kategori Hybrid Dropdown / Input Ketik */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label>Kategori Produk</Label>
                    <button 
                      type="button" 
                      onClick={() => {
                        setIsCustomCategory(!isCustomCategory);
                        setCategory("");
                        setCustomCategory("");
                      }}
                      className="text-xs font-semibold text-emerald-600 hover:underline"
                    >
                      {isCustomCategory ? " pilihan dari daftar" : "➕ Ketik Manual Baru"}
                    </button>
                  </div>
                  {isCustomCategory ? (
                    <Input placeholder="Ketik nama kategori baru" value={customCategory} onChange={e => setCustomCategory(e.target.value)} required />
                  ) : (
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih kategori barang" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXISTING_CATEGORIES.map((cat, i) => (
                          <SelectItem key={i} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Jenis Tipe & Berat Pengiriman */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Tipe Layanan</Label>
                    <Select value={productType} onValueChange={(val: "barang" | "jasa") => setProductType(val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="barang">📦 Barang Fisik</SelectItem>
                        <SelectItem value="jasa">🛠️ Jasa / Layanan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="weight">Berat Pengiriman <span className="text-zinc-400 font-normal">(Gram)</span></Label>
                    <Input id="weight" type="number" placeholder="Contoh: 500" value={weight} onChange={e => setWeight(e.target.value)} disabled={productType === "jasa"} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="desc">Deskripsi Lengkap Produk</Label>
                  <Textarea id="desc" placeholder="Tulis rincian deskripsi spesifikasi produk agar menarik pembeli..." rows={4} value={description} onChange={e => setDescription(e.target.value)} />
                </div>
              </CardContent>
            </Card>

            {/* STRUKTUR INPUT VARIANT */}
            <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between border-b pb-3 mb-2 border-zinc-100 dark:border-zinc-800">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-1.5">
                    <Layers className="h-4 w-4 text-emerald-600" /> Varian Produk
                  </CardTitle>
                  <CardDescription>Aktifkan jika barang memiliki opsi seperti ukuran, warna, atau model.</CardDescription>
                </div>
                <Switch checked={hasVariants} onCheckedChange={setHasVariants} className="data-[state=checked]:bg-emerald-600" />
              </CardHeader>
              
              {hasVariants && (
                <CardContent className="pt-4 space-y-6">
                  {variantGroups.map((group, groupIndex) => (
                    <div key={groupIndex} className="p-4 rounded-lg border border-zinc-100 bg-zinc-50/50 dark:border-zinc-800 dark:bg-zinc-950/40 space-y-3 relative">
                      <button 
                        type="button" 
                        onClick={() => removeVariantGroup(groupIndex)}
                        className="absolute top-3 right-3 text-zinc-400 hover:text-rose-600 text-xs flex items-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Nama Varian (Tingkat {groupIndex + 1})</Label>
                          <Input 
                            placeholder="Contoh: SIZE, WARNA" 
                            value={group.name} 
                            onChange={e => {
                              const updated = [...variantGroups];
                              updated[groupIndex].name = e.target.value.toUpperCase();
                              setVariantGroups(updated);
                            }}
                          />
                        </div>
                        
                        <div className="md:col-span-2 space-y-1.5">
                          <Label className="text-xs">Isi Nilai Varian (Ketik & klik Tambah)</Label>
                          <div className="flex gap-2">
                            <Input 
                              placeholder="Contoh: 38, HITAM, XL" 
                              value={currentOptionInputs[groupIndex]} 
                              onChange={e => {
                                const updatedInputs = [...currentOptionInputs];
                                updatedInputs[groupIndex] = e.target.value;
                                setCurrentOptionInputs(updatedInputs);
                              }}
                              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addOptionTag(groupIndex); } }}
                            />
                            <Button type="button" size="sm" className="bg-zinc-800 text-white" onClick={() => addOptionTag(groupIndex)}>Tambah</Button>
                          </div>
                        </div>
                      </div>

                      {/* Render Option Badge Tags */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {group.options.map((opt, optIndex) => (
                          <Badge key={optIndex} variant="secondary" className="bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200 font-bold gap-1 px-2">
                            {opt}
                            <button type="button" onClick={() => removeOptionTag(groupIndex, optIndex)} className="text-zinc-400 hover:text-rose-600 font-normal">×</button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}

                  {variantGroups.length < 2 && (
                    <Button type="button" variant="outline" size="sm" onClick={addVariantGroup} className="border-dashed border-zinc-300 w-full text-zinc-600">
                      <Plus className="h-3.5 w-3.5 mr-1" /> Tambah Kelompok Varian Lain (Maks 2)
                    </Button>
                  )}
                </CardContent>
              )}
            </Card>

            {/* INPUT HARGA DASAR (Hanya tampil jika TANPA VARIAN) */}
            {!hasVariants && (
              <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base font-bold flex items-center gap-1.5"><Package className="h-4 w-4 text-emerald-600" /> Harga Dasar & Manajemen Gudang</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cost">Cost Price (Modal HPP)</Label>
                      <Input id="cost" type="number" placeholder="Rp" value={costPrice} onChange={e => setCostPrice(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="base">Base Price (Harga Normal)</Label>
                      <Input id="base" type="number" placeholder="Rp" value={basePrice} onChange={e => setBasePrice(e.target.value)} required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="min">Minimum Price (Batas Bawah)</Label>
                      <Input id="min" type="number" placeholder="Rp" value={minimumPrice} onChange={e => setMinimumPrice(e.target.value)} required />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4 border-zinc-100 dark:border-zinc-800">
                    <div className="space-y-1.5">
                      <Label>Lokasi Penempatan Gudang</Label>
                      <Select value={globalWarehouse} onValueChange={setGlobalWarehouse}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {WAREHOUSES.map((wh, idx) => (
                            <SelectItem key={idx} value={wh}>{wh}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="gStock">Jumlah Stok Barang</Label>
                      <Input id="gStock" type="number" placeholder="0" value={globalStock} onChange={e => setGlobalStock(e.target.value)} required />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Navigasi Footer Step 1 */}
            <div className="flex justify-end pt-2">
              <Button 
                type="button" 
                onClick={() => {
                  if (!title) { alert("Nama produk tidak boleh kosong."); return; }
                  setStep(2);
                }} 
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Selanjutnya Set Stok & Harga <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: MATRIKS KOMBINASI HARGA TIER DAN STOK */}
      {step === 2 && (
        <div className="space-y-4 animate-in fade-in duration-200">
          <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-bold">Pengaturan Matriks Distribusi Stok & Harga</CardTitle>
              <CardDescription>Sesuaikan pembagian nominal penjualan berdasarkan kelompok tier agen dan ketersediaan logistik gudang.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              {!hasVariants ? (
                /* INPUT HARGA TIER TANPA VARIAN */
                <div className="space-y-4">
                  <div className="bg-zinc-50 dark:bg-zinc-950 p-4 rounded-lg border border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Atur Nominal Harga Tier Global</p>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      {PRICE_TIERS.map((tier) => (
                        <div key={tier} className="space-y-1">
                          <Label className="text-xs">{tier}</Label>
                          <Input 
                            type="number" 
                            placeholder="Rp" 
                            value={variantData["GLOBAL"]?.prices?.[tier] || ""} 
                            onChange={(e) => {
                              const value = e.target.value;
                              setVariantData(prev => ({
                                ...prev,
                                "GLOBAL": {
                                  stock: globalStock,
                                  warehouse: globalWarehouse,
                                  prices: { ...(prev["GLOBAL"]?.prices || {}), [tier]: value }
                                }
                              }));
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* MATRIKS KOMBINASI DENGAN VARIAN */
                <div className="space-y-4 overflow-x-auto">
                  {combinations.length === 0 ? (
                    <p className="text-sm text-center text-zinc-400 py-6">Belum ada kombinasi varian valid yang dibuat. Harap isi nilai opsi variasi di langkah awal.</p>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 font-bold">
                          <th className="p-3">Kombinasi Opsi Varian</th>
                          <th className="p-3 w-36">Pilih Gudang</th>
                          <th className="p-3 w-24">Stok</th>
                          {PRICE_TIERS.map(tier => (
                            <th key={tier} className="p-3 min-w-[110px]">{tier} (Rp)</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {combinations.map((comb, index) => {
                          const key = comb.join("_");
                          const current = variantData[key] || { stock: "", warehouse: WAREHOUSES[0], prices: {} };

                          return (
                            <tr key={index} className="border-b border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/50">
                              {/* Opsi Name Label */}
                              <td className="p-3 font-semibold text-zinc-800 dark:text-zinc-200">
                                <div className="flex flex-col gap-1">
                                  {comb.map((c, i) => (
                                    <Badge key={i} variant="outline" className="w-fit text-[10px] bg-white border-zinc-300 px-1 py-0">{c}</Badge>
                                  ))}
                                </div>
                              </td>

                              {/* Pilihan Gudang */}
                              <td className="p-2">
                                <select
                                  value={current.warehouse}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setVariantData(prev => ({
                                      ...prev,
                                      [key]: { ...current, warehouse: val }
                                    }));
                                  }}
                                  className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 rounded p-1.5 focus:ring-1 focus:ring-emerald-500"
                                >
                                  {WAREHOUSES.map((w, i) => <option key={i} value={w}>{w}</option>)}
                                </select>
                              </td>

                              {/* Input Total Stok */}
                              <td className="p-2">
                                <Input 
                                  type="number" 
                                  placeholder="0" 
                                  className="h-8 text-center" 
                                  value={current.stock}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setVariantData(prev => ({
                                      ...prev,
                                      [key]: { ...current, stock: val }
                                    }));
                                  }}
                                />
                              </td>

                              {/* Kolom Harga Per-Tier */}
                              {PRICE_TIERS.map((tier) => (
                                <td key={tier} className="p-2">
                                  <Input 
                                    type="number" 
                                    placeholder="Rp" 
                                    className="h-8 text-xs focus-visible:ring-emerald-500"
                                    value={current.prices[tier] || ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setVariantData(prev => ({
                                        ...prev,
                                        [key]: {
                                          ...current,
                                          prices: { ...current.prices, [tier]: val }
                                        }
                                      }));
                                    }}
                                  />
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

            </CardContent>
          </Card>

          {/* Navigasi Aksi Akhir */}
          <div className="flex justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setStep(1)} className="border-zinc-300 text-zinc-600">
              <ChevronLeft className="h-4 w-4 mr-1" /> Kembali ke Detail Produk
            </Button>
            <Button type="button" onClick={handleSubmitAll} className="bg-emerald-600 text-white hover:bg-emerald-700 font-bold px-6">
              Simpan & Rilis Produk
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}