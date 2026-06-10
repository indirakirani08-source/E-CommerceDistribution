"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { CartProvider } from "@/context/CartContext";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const hiddenLayoutRoutes = [
    "/login",
    "/register",
    "/settings"
  ];

  const showNavbarAndFooter =
    !hiddenLayoutRoutes.includes(pathname) &&
    !pathname.startsWith("/admin");

  return (
    <CartProvider>
      {showNavbarAndFooter && <Navbar />}

      <main className="flex-1">
        {children}
      </main>

      {showNavbarAndFooter && <Footer />}
    </CartProvider>
  );
}