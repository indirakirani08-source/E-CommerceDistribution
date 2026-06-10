"use client";

import React, { useState, useEffect } from "react";
import {
  Check,
  ArrowUpCircle,
  ShieldAlert,
  Loader2,
  UploadCloud,
  FileText,
  AlertCircle,
  X,
  ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";

// ─── Data ───────────────────────────────────────────────────────────────────

const TIER_OPTIONS = [
  {
    id: "distributor",
    name: "Distributor Utama",
    discount: "Diskon hingga 40%",
    description: "Hak eksklusif distribusi wilayah, stok langsung dari pusat.",
    benefits: [
      "Harga produk paling murah, diskon hingga 40%",
      "Hak eksklusif wilayah distribusi kabupaten/kota",
      "Prioritas stok & produk baru",
      "Marketing kit + reward penjualan tahunan",
    ],
  },
  {
    id: "agen",
    name: "Agen Resmi",
    discount: "Diskon hingga 30%",
    description: "Mitra utama yang menyuplai sub agen & reseller.",
    benefits: [
      "Potongan harga besar, diskon hingga 30%",
      "Akses grup koordinasi eksklusif tim pusat",
      "Mendapat leads pembeli retail dari pusat",
    ],
  },
  {
    id: "sub_agen",
    name: "Sub Agen",
    discount: "Diskon hingga 20%",
    description: "Tingkatan menengah untuk menyuplai jaringan reseller.",
    benefits: [
      "Diskon kompetitif hingga 20%",
      "Bisa menyuplai produk ke reseller di bawahnya",
      "Bimbingan kelas jualan berkala",
    ],
  },
  {
    id: "reseller",
    name: "Reseller",
    discount: "Diskon mulai 10%",
    description: "Mulai berjualan tanpa stok dalam jumlah besar.",
    benefits: [
      "Harga khusus reseller, diskon mulai dari 10%",
      "Sistem dropship tersedia",
      "Akses foto & video produk siap pakai",
    ],
  },
];

const TIER_HIERARCHY = ["distributor", "agen", "sub_agen", "reseller", "konsumen"];

const TIER_LABEL_MAP: Record<string, string> = {
  konsumen: "Konsumen",
  reseller: "Reseller",
  sub_agen: "Sub Agen",
  agen: "Agen Resmi",
  distributor: "Distributor Utama",
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

// ─── Component ──────────────────────────────────────────────────────────────

export default function TierUpgradePage() {
  const supabase = createClient();
  const router = useRouter();

  const [currentTier, setCurrentTier] = useState("konsumen");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTier, setSelectedTier] = useState<string>("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { router.push("/login"); return; }

        const { data: profile } = await supabase
          .from("profiles")
          .select("level")
          .eq("id", session.user.id)
          .single();

        if (profile?.level) setCurrentTier(profile.level);
      } catch (error) {
        console.error("Gagal memuat profil:", error);
      } finally {
        setIsLoading(false);
      }
    }
    loadProfile();
  }, [supabase, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!ALLOWED_FILE_TYPES.includes(selected.type)) {
      showToast("Format tidak didukung. Gunakan PDF, JPG, atau PNG.", "error");
      e.target.value = "";
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      showToast("Ukuran file melebihi batas 5MB.", "error");
      e.target.value = "";
      return;
    }
    setFile(selected);
  };

  const uploadDocument = async (userId: string, file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const filePath = `${userId}/${Date.now()}.${fileExt}`;
    const { error: uploadError } = await supabase.storage
      .from("partnership-docs")
      .upload(filePath, file, { cacheControl: "3600", upsert: false });
    if (uploadError) throw uploadError;
    const { data: { publicUrl } } = supabase.storage.from("partnership-docs").getPublicUrl(filePath);
    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTier) { showToast("Pilih tingkat kemitraan terlebih dahulu.", "error"); return; }
    if (!reason.trim()) { showToast("Isi rencana atau alasan pengajuan.", "error"); return; }
    if (!file) { showToast("Unggah dokumen pendukung.", "error"); return; }

    setIsSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { showToast("Sesi login berakhir. Silakan login kembali.", "error"); router.push("/login"); return; }

      const userId = session.user.id;
      const docUrl = await uploadDocument(userId, file);

      const { error: insertError } = await supabase.from("partnership_requests").insert({
        user_id: userId,
        current_tier: currentTier,
        requested_tier: selectedTier,
        reason: reason.trim(),
        document_url: docUrl,
        status: "pending",
      });

      if (insertError) throw insertError;

      const targetName = TIER_OPTIONS.find((t) => t.id === selectedTier)?.name;
      showToast(`Pengajuan ${targetName} berhasil dikirim. Tim admin akan memvalidasi dokumen Anda.`);
      setSelectedTier("");
      setReason("");
      setFile(null);
    } catch (error: any) {
      showToast(
        error?.message?.includes("relation")
          ? "Fitur pengajuan belum tersedia. Hubungi admin."
          : "Terjadi kesalahan. Silakan coba kembali.",
        "error"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentTierIndex = TIER_HIERARCHY.indexOf(currentTier);
  const availableTiers = TIER_OPTIONS.filter(
    (tier) => TIER_HIERARCHY.indexOf(tier.id) < currentTierIndex
  );
  const activeTier = TIER_OPTIONS.find((t) => t.id === selectedTier);
  const hasUpgradeAvailable = availableTiers.length > 0;

  // ── Loading ──
  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-4 space-y-8">

      {/* ── Page Header ── */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 mb-1">
          Kemitraan Bisnis
        </p>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          Ajukan Tingkat Mitra
        </h1>
        <p className="text-sm text-zinc-500 mt-1">
          Status saat ini:{" "}
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
            {TIER_LABEL_MAP[currentTier] ?? currentTier}
          </span>
        </p>
      </div>

      {/* ── Already at top tier ── */}
      {!hasUpgradeAvailable && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/20 p-5 flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              Anda sudah di tingkat tertinggi
            </p>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
              Tidak ada tingkatan di atas <b>{TIER_LABEL_MAP[currentTier]}</b>.
            </p>
          </div>
        </div>
      )}

      {hasUpgradeAvailable && (
        <form onSubmit={handleSubmit} className="space-y-8">

          {/* ── Step 1: Pilih Tier ── */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0">1</span>
              <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Pilih tingkat kemitraan</h2>
            </div>

            <div className="space-y-2">
              {availableTiers.map((tier) => {
                const isSelected = selectedTier === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedTier(tier.id)}
                    className={`w-full text-left rounded-xl border px-4 py-3.5 transition-all duration-150 ${
                      isSelected
                        ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 ring-1 ring-emerald-500"
                        : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Radio indicator */}
                        <div className={`h-4 w-4 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${
                          isSelected ? "border-emerald-500 bg-emerald-500" : "border-zinc-300 dark:border-zinc-600"
                        }`}>
                          {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 leading-tight">
                            {tier.name}
                          </p>
                          <p className="text-xs text-zinc-500 mt-0.5 truncate">{tier.description}</p>
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full">
                        {tier.discount}
                      </span>
                    </div>

                    {/* Expanded benefits */}
                    {isSelected && (
                      <ul className="mt-3 pt-3 border-t border-emerald-100 dark:border-emerald-900 space-y-1.5">
                        {tier.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                            <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* ── Step 2 & 3 — only visible after tier is selected ── */}
          {selectedTier && (
            <>
              {/* ── Step 2: Alasan ── */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0">2</span>
                  <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Ceritakan rencana bisnis Anda</h2>
                </div>
                <Textarea
                  placeholder="Contoh: Saya memiliki ruko fisik di Kecamatan Sukomoro dan siap menyuplai stok untuk wilayah sekitar..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="min-h-[100px] text-sm resize-none border-zinc-200 dark:border-zinc-800"
                />
              </section>

              {/* ── Step 3: Upload ── */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0">3</span>
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Unggah dokumen pendukung</h2>
                    <p className="text-xs text-zinc-400">KTP, foto toko, atau NPWP · PDF / JPG / PNG · maks. 5 MB</p>
                  </div>
                </div>

                {!file ? (
                  <label className="relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors cursor-pointer py-8 bg-zinc-50/50 dark:bg-zinc-950/30">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleFileChange}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    <UploadCloud className="h-8 w-8 text-zinc-300 dark:text-zinc-600" />
                    <span className="text-xs text-zinc-500 font-medium">Klik untuk pilih berkas</span>
                  </label>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-3">
                    <FileText className="h-5 w-5 text-emerald-600 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">{file.name}</p>
                      <p className="text-[11px] text-zinc-400">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="text-zinc-400 hover:text-rose-500 transition-colors p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/20"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </section>

              {/* ── Submit ── */}
              <div className="pt-1 space-y-3">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl"
                >
                  {isSubmitting ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Mengirim pengajuan...</>
                  ) : (
                    <><span>Kirim Pengajuan {activeTier?.name}</span><ChevronRight className="h-4 w-4 ml-1" /></>
                  )}
                </Button>
                <p className="flex items-start gap-1.5 text-[11px] text-zinc-400 leading-relaxed">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                  Persetujuan harga modal diberikan setelah dokumen divalidasi oleh Manajemen Pusat.
                </p>
              </div>
            </>
          )}
        </form>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed inset-0 z-50 flex items-end justify-center pb-8 pointer-events-none px-4">
          <div
            className={`flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-xl text-white text-sm font-medium animate-in slide-in-from-bottom-4 fade-in duration-200 max-w-sm ${
              toast.type === "success" ? "bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-900" : "bg-red-500"
            }`}
          >
            {toast.type === "success" ? (
              <div className="h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
                <Check className="h-3 w-3 text-white" />
              </div>
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}