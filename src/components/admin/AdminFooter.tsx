"use client";

import React from "react";
import { Store } from "lucide-react";

export default function AdminFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/50">
      <div className="flex flex-col items-center justify-between gap-1 sm:flex-row">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <Store className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            &copy; {currentYear}{" "}
            <span className="font-semibold text-zinc-500 dark:text-zinc-300">
              CandraStore
            </span>{" "}
            Admin Panel
          </span>
        </div>
        <span className="text-[10px] text-zinc-400">
          Wholesale B2B ERP System
        </span>
      </div>
    </footer>
  );
}
