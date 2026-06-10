"use client";

import React from "react";
import { 
  Store, 
  Target, 
  Heart, 
  Sparkles, 
  MonitorCloud, 
  ShieldCheck, 
  Users 
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-16 animate-in fade-in duration-500">
      
      {/* HERO SECTION */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900 rounded-full px-4 py-1">
          Tentang CandraStore
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
          Solusi Digital & Kebutuhan Gaya Hidup dalam <span className="text-emerald-600">Satu Platform</span>
        </h1>
        <p className="text-lg text-zinc-500 dark:text-zinc-400 leading-relaxed">
          CandraStore hadir sebagai platform serba ada yang menjembatani kebutuhan produk fisik berkualitas tinggi seperti skincare dan fashion, sekaligus menyediakan layanan jasa pembuatan website profesional.
        </p>
      </div>

      <hr className="border-zinc-100 dark:border-zinc-800" />

      {/* STATS SECTION */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-center">
        {[
          { angka: "1,500+", teks: "Produk Terjual" },
          { angka: "99%", teks: "Klien Jasa Puas" },
          { angka: "24/7", teks: "Dukungan Layanan" },
          { angka: "5+", teks: "Tahun Pengalaman" },
        ].map((stat, idx) => (
          <div key={idx} className="bg-zinc-50/50 dark:bg-zinc-900/40 border border-zinc-100 dark:border-zinc-800/80 p-6 rounded-2xl">
            <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{stat.angka}</p>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-1">{stat.teks}</p>
          </div>
        ))}
      </div>

      {/* VISI & MISI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden relative group">
          <CardContent className="p-8 space-y-4">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl w-fit">
              <Target className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Visi Kami</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Menjadi platform perdagangan dan layanan digital terpercaya di Indonesia yang menginspirasi gaya hidup modern, serta membantu mempercepat digitalisasi bisnis skala UMKM hingga profesional melalui teknologi website mutakhir.
            </p>
          </CardContent>
        </Card>

        <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 overflow-hidden relative group">
          <CardContent className="p-8 space-y-4">
            <div className="p-3 bg-yellow-50 dark:bg-yellow-950/50 text-yellow-600 dark:text-yellow-400 rounded-xl w-fit">
              <Heart className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Misi Kami</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Menyediakan produk kecantikan dan pakaian original yang aman, memberikan konsultasi serta pengerjaan website yang solutif, transparan, dan berkinerja tinggi, serta mengutamakan kepuasan pelanggan di setiap transaksi.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* LAYANAN UTAMA KAMI */}
      <div className="space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Mengapa Memilih CandraStore?</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">Pilar utama pelayanan yang kami tawarkan untuk Anda.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: <Sparkles className="h-5 w-5 text-emerald-600" />,
              title: "Skincare & Fashion Pilihan",
              desc: "Seluruh produk fisik dikurasi dengan ketat, dijamin 100% original, bersertifikat, dan mengikuti tren masa kini."
            },
            {
              icon: <MonitorCloud className="h-5 w-5 text-blue-600" />,
              title: "Jasa Website Profesional",
              desc: "Mulai dari landing page, portofolio, hingga e-commerce dikerjakan dengan teknologi web modern, cepat, dan SEO-friendly."
            },
            {
              icon: <ShieldCheck className="h-5 w-5 text-purple-600" />,
              title: "Transaksi Aman & Transparan",
              desc: "Didukung sistem integrasi database yang andal, memastikan data akun, riwayat belanja, dan transaksi Anda terlindungi."
            }
          ].map((item, index) => (
            <div 
              key={index} 
              className="p-6 border border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-950 shadow-sm hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300"
            >
              <div className="p-2.5 bg-zinc-50 dark:bg-zinc-900 rounded-lg w-fit mb-4">
                {item.icon}
              </div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50 mb-2">{item.title}</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}