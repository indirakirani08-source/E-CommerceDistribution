"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

// Tentukan tipe data untuk Item di dalam Cart
export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}

// Tentukan tipe data untuk struktur Context
interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getCartTotal: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  // Load data cart dari localStorage saat aplikasi pertama kali dimuat
  useEffect(() => {
    const savedCart = localStorage.getItem("cart");
    if (savedCart) {
      setCart(JSON.parse(savedCart));
    }
  }, []);

  // Simpan ke localStorage setiap ada perubahan pada cart
  useEffect(() => {
    if (cart.length > 0) {
      localStorage.setItem("cart", JSON.stringify(cart));
    } else {
      localStorage.removeItem("cart");
    }
  }, [cart]);

  // Fungsi Tambah ke Keranjang
  const addToCart = (product: Omit<CartItem, "quantity">) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      
      if (existingItem) {
        // Jika item sudah ada, naikkan jumlahnya (quantity + 1)
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      // Jika item belum ada, masukkan sebagai item baru dengan quantity = 1
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  // Fungsi Hapus dari Keranjang
  const removeFromCart = (id: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  // Fungsi Bersihkan Keranjang
  const clearCart = () => {
    setCart([]);
  };

  // Fungsi Hitung Total Barang di Keranjang (Untuk badge angka di icon Cart)
  const getCartCount = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  // Fungsi Hitung Total Harga Belanjaan
  const getCartTotal = () => {
    return cart.reduce((total, item) => total + item.price * item.quantity, 0);
  };

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, clearCart, getCartCount, getCartTotal }}>
      {children}
    </CartContext.Provider>
  );
}

// Custom Hook agar pemanggilan di komponen lain lebih rapi dan simpel
export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart harus digunakan di dalam CartProvider");
  }
  return context;
}