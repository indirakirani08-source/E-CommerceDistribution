"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Warehouse,
  Tag,
  Percent,
  Users,
  Store,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/* ── Konfigurasi Navigasi ── */
export const NAV_ITEMS = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Produk", href: "/admin/products", icon: Package },
  { label: "Pesanan", href: "/admin/orders", icon: ShoppingCart },
  { label: "Inventaris", href: "/admin/inventory", icon: Warehouse },
  { label: "Harga Tier", href: "/admin/pricing", icon: Tag },
  { label: "Diskon", href: "/admin/discount", icon: Percent },
  { label: "Kemitraan", href: "/admin/partnership", icon: Users },
];

/* ── Shared Nav List (Desktop) ── */
function NavList({ collapsed }: { collapsed: boolean }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-0.5 px-2 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-emerald-600/15 text-emerald-400"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            )}
            title={collapsed ? item.label : undefined}
          >
            {/* Active indicator — garis kiri */}
            {isActive && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-emerald-500" />
            )}
            <Icon
              className={cn(
                "h-5 w-5 shrink-0 transition-colors",
                isActive
                  ? "text-emerald-500"
                  : "text-zinc-500 group-hover:text-zinc-300"
              )}
            />
            <span
              className={cn(
                "truncate transition-all duration-200",
                collapsed && "sr-only"
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ── Mobile Nav List (terpisah agar hook aman) ── */
function MobileNavList({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-0.5 px-2 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "relative group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-emerald-600/15 text-emerald-400"
                : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
            )}
          >
            {isActive && (
              <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-emerald-500" />
            )}
            <Icon
              className={cn(
                "h-5 w-5 shrink-0",
                isActive
                  ? "text-emerald-500"
                  : "text-zinc-500 group-hover:text-zinc-300"
              )}
            />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ── Sidebar Header ── */
function SidebarHeader({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="flex h-16 items-center gap-2.5 border-b border-zinc-800 px-4 shrink-0">
      <Store className="h-6 w-6 shrink-0 text-emerald-500" />
      <div
        className={cn(
          "overflow-hidden transition-all duration-200 whitespace-nowrap",
          collapsed ? "w-0 opacity-0" : "w-auto opacity-100"
        )}
      >
        <span className="text-base font-bold text-zinc-100">
          Candra<span className="text-emerald-500">Store</span>
        </span>
        <span className="ml-1.5 rounded-sm bg-emerald-600/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
          Admin
        </span>
      </div>
    </div>
  );
}

/* ── Props ── */
interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

/* ══════════════════════════════════════════════
   Desktop Sidebar + Mobile Sheet
   ══════════════════════════════════════════════ */
export default function AdminSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  return (
    <>
      {/* ── Desktop Sidebar ── */}
      <aside
        className={cn(
          "hidden md:flex flex-col h-screen sticky top-0 border-r border-zinc-800 bg-zinc-900 dark:bg-zinc-950 transition-all duration-200 shrink-0",
          collapsed ? "w-16" : "w-60"
        )}
      >
        <SidebarHeader collapsed={collapsed} />
        <NavList collapsed={collapsed} />

        {/* Collapse toggle */}
        <div className="border-t border-zinc-800 p-2 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" />
                <span>Tutup Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* ── Mobile Sidebar (Sheet) ── */}
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent
          side="left"
          className="w-64 border-zinc-800 bg-zinc-900 p-0 dark:bg-zinc-950 [&>button]:text-zinc-400 [&>button]:hover:text-zinc-200"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Menu Navigasi Admin</SheetTitle>
          </SheetHeader>

          <div className="flex h-full flex-col">
            <SidebarHeader collapsed={false} />
            <MobileNavList onNavigate={onMobileClose} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
