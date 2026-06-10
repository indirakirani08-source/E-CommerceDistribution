"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

import {
  Mail,
  Lock,
  Loader2,
  ShoppingBag,
  AlertCircle,
  ArrowLeft,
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

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"email" | "otp">("email");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(0);

  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [countdown]);

  useEffect(() => {
    if (step === "otp" && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step]);

  const handleSendOTP = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          shouldCreateUser: false,
        },
      });

      if (error) throw error;

      setStep("otp");
      setCountdown(60);
    } catch (error: any) {
      setErrorMessage(
        error.message ||
          "Gagal mengirim kode OTP. Pastikan email Anda sudah terdaftar.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: "email",
      });

      if (error) throw error;

      window.location.replace("/");
    } catch (error: any) {
      setErrorMessage(
        error.message || "Kode verifikasi salah atau telah kedaluwarsa."
      );
      setOtp("");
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
          {step === "email" ? "Masuk ke Akun Anda" : "Verifikasi OTP"}
        </CardTitle>

        <CardDescription className="text-sm text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto">
          {step === "email"
            ? "Masukkan alamat email Anda untuk menerima kode verifikasi sekali pakai."
            : `Masukkan kode unik yang baru saja kami kirimkan ke ${email}`}
        </CardDescription>
      </CardHeader>

      <form onSubmit={step === "email" ? handleSendOTP : handleVerifyOTP}>
        <CardContent className="grid grid-cols-1 gap-4 py-2">
          {errorMessage && (
            <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400 animate-in fade-in zoom-in-95 duration-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Terjadi Kesalahan</p>
                <p className="text-rose-500/90 dark:text-rose-400/90 text-xs mt-0.5">
                  {errorMessage}
                </p>
              </div>
            </div>
          )}

          {step === "email" && (
            <div className="space-y-1.5">
              <Label
                htmlFor="email"
                className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
              >
                Alamat Email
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
          )}

          {step === "otp" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="otp"
                  className="text-zinc-700 dark:text-zinc-300 text-xs font-medium"
                >
                  Kode Verifikasi
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none" />
                  <Input
                    id="otp"
                    ref={otpInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    placeholder="00000000"
                    className="pl-10 text-center text-lg font-bold tracking-[0.5em] h-10 focus-visible:ring-emerald-500 dark:bg-zinc-900"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))
                    }
                    required
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Bagian Resend OTP Code */}
              <div className="flex items-center justify-center min-h-[1.5rem]">
                {countdown > 0 ? (
                  <p className="text-xs text-zinc-500">
                    Kirim ulang kode dalam{" "}
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                      {countdown} detik
                    </span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleSendOTP}
                    className="text-xs font-medium text-emerald-600 hover:text-emerald-700 transition hover:underline focus:outline-none"
                    disabled={isLoading}
                  >
                    Kirim ulang kode verifikasi
                  </button>
                )}
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 pt-4 pb-8">
          <Button
            type="submit"
            className="w-full h-10 bg-emerald-600 text-white hover:bg-emerald-700 font-medium transition-colors"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Memproses...
              </>
            ) : step === "email" ? (
              "Kirim Kode Verifikasi"
            ) : (
              "Verifikasi & Masuk"
            )}
          </Button>

          <div className="flex items-center justify-center text-xs">
            {step === "otp" ? (
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setOtp("");
                  setCountdown(0);
                  setErrorMessage(null);
                }}
                className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 inline-flex items-center gap-1.5 transition-colors focus:outline-none"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Ganti alamat email
              </button>
            ) : (
              <p className="text-zinc-500 dark:text-zinc-400">
                Belum punya akun?{" "}
                <Link
                  href="/register"
                  className="font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 transition hover:underline"
                >
                  Daftar sekarang
                </Link>
              </p>
            )}
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
