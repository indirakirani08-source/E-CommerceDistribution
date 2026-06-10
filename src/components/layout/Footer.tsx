"use client";

import React from "react";
import Link from "next/link";
import { Store, ShieldCheck, Truck, RefreshCw, HelpCircle } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Garansi SKU & Barcode Valid</span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <Truck className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Tracking Pengiriman</span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <RefreshCw className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Sistem Retur Produk</span>
            </div>
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <HelpCircle className="h-5 w-5 text-emerald-600 shrink-0" />
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Layanan Jasa Terjadwal</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
          
          {/* Kolom Profil Usaha */}
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <Store className="h-6 w-6 text-emerald-600" />
              <span className="text-xl font-bold text-zinc-900 dark:text-zinc-50">CandraStore</span>
            </div>
            <p className="text-sm leading-relaxed text-zinc-500 dark:text-zinc-400 max-w-sm">
              Platform penyedia produk Skincare & Fashion berkualitas tinggi, serta layanan Jasa Pembuatan Website dan Editing Video profesional.
            </p>
          </div>

          {/* Kolom Belanja Produk */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Produk</h4>
            <ul className="space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/produk/skincare" className="hover:text-emerald-600">Skincare</Link></li>
              <li><Link href="/produk/fashion" className="hover:text-emerald-600">Fashion</Link></li>
              <li><Link href="/katalog" className="hover:text-emerald-600">Semua Display</Link></li>
            </ul>
          </div>

          {/* Kolom Layanan Jasa */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Layanan Jasa</h4>
            <ul className="space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/jasa/web-dev" className="hover:text-emerald-600">Bikin Website</Link></li>
              <li><Link href="/jasa/video-editing" className="hover:text-emerald-600">Editing Video</Link></li>
              <li><Link href="/jasa" className="hover:text-emerald-600">Cek Sisa Slot Jasa</Link></li>
            </ul>
          </div>

          {/* Kolom Kemitraan & Kontak */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Kemitraan B2B</h4>
            <ul className="space-y-2 text-sm text-zinc-500 dark:text-zinc-400">
              <li><Link href="/kemitraan" className="hover:text-emerald-600">Program Agen & Reseller</Link></li>
              <li><Link href="/retur" className="hover:text-emerald-600">Ajukan Retur Barang</Link></li>
              <li><Link href="/tracking" className="hover:text-emerald-600">Tracking Resi</Link></li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bagian Bawah: Copyright */}
      <div className="border-t border-zinc-200 bg-zinc-100 py-6 dark:border-zinc-800 dark:bg-zinc-950/40">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-zinc-500 dark:text-zinc-400 sm:px-6 lg:px-8">
          &copy; {currentYear} Candra Store. All rights reserved. Powered by Wholesale B2B ERP System.
        </div>
      </div>
    </footer>
  );
}