"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Loader2,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  Contact,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RegisterPage() {
  const supabase = createClient();
  const router = useRouter();

  // States
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.includes("@")) {
      setErrorMessage(
        "Format email tidak valid (harus mengandung karakter '@').",
      );
      return;
    }
    if (email.length < 8) {
      setErrorMessage("Email terlalu pendek, minimal harus 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Password dan konfirmasi password tidak cocok.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password harus memiliki minimal 6 karakter.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone_number: phoneNumber,
          },
        },
      });

      if (error) throw error;

      setSuccessMessage(
        "Pendaftaran berhasil! Mengalihkan ke halaman login...",
      );

      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (error: any) {
      setErrorMessage(error.message || "Terjadi kesalahan saat mendaftar.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-zinc-200 shadow-xl dark:border-zinc-800 bg-white dark:bg-zinc-950">
      <CardHeader className="space-y-1.5 text-center pt-8 pb-4">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Buat Akun Baru
        </CardTitle>
        <CardDescription className="text-sm text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto">
          Daftar sekarang dan nikmati kemudahan berbelanja online bersama kami
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleRegister}>
        <CardContent className="grid grid-cols-1 gap-4 py-2">
          {/* Alert Feedback Error */}
          {errorMessage && (
            <div className="flex items-start gap-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-600 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50 animate-in fade-in zoom-in-95 duration-200">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Gagal Mendaftar</p>
                <p className="text-rose-500/90 dark:text-rose-400/90 text-xs mt-0.5">
                  {errorMessage}
                </p>
              </div>
            </div>
          )}

          {/* Alert Feedback Sukses */}
          {successMessage && (
            <div className="flex items-start gap-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-600 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/50 animate-in fade-in zoom-in-95 duration-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Registrasi Sukses</p>
                <p className="text-emerald-500/90 dark:text-emerald-400/90 text-xs mt-0.5">
                  {successMessage}
                </p>
              </div>
            </div>
          )}

          {/* Input Nama Lengkap */}
          <div className="space-y-1.5">
            <Label
              htmlFor="fullName"
              className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              Nama Lengkap
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
              <Input
                id="fullName"
                type="text"
                placeholder="John Doe"
                className="pl-10 h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Input Nomor Telepon */}
          <div className="space-y-1.5">
            <Label
              htmlFor="phone_number"
              className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              Nomor Telepon
            </Label>
            <div className="relative">
              <Contact className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
              <Input
                id="phone_number"
                type="tel"
                placeholder="08xxxxxxxxxx"
                className="pl-10 h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Input Email */}
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              Email
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
              <Input
                id="email"
                type="email"
                placeholder="nama@email.com"
                className="pl-10 h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Input Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor="password"
              className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="pl-10 pr-10 h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 focus:outline-none"
                disabled={isLoading}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Input Konfirmasi Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor="confirmPassword"
              className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
            >
              Konfirmasi Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="••••••••"
                className="pl-10 pr-10 h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 focus:outline-none"
                disabled={isLoading}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 pt-4 pb-8">
          <Button
            type="submit"
            className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-medium transition-colors dark:bg-emerald-600 dark:hover:bg-emerald-700"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Mendaftarkan Akun...
              </>
            ) : (
              "Daftar Sekarang"
            )}
          </Button>

          <div className="text-center text-sm text-zinc-500 dark:text-zinc-400">
            Sudah punya akun?{" "}
            <a
              href="/login"
              className="font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 inline-flex items-center gap-1 transition-colors hover:underline"
            >
              Masuk di sini <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
