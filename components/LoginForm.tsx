"use client";

import { useState, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { clearStoredSession, fetchStudentMe, getStoredToken, loginStudent } from "@/lib/api";

interface LoginFormProps {
  compact?: boolean;
}

export function LoginForm({ compact = false }: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setCheckingSession(true);
      try {
        await fetchStudentMe();
        if (!cancelled) router.replace("/dashboard");
      } catch {
        clearStoredSession();
        if (!cancelled) setCheckingSession(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmed = identifier.trim();
    if (!trimmed) {
      setError("Please enter your username, email, or phone.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      await loginStudent({
        identifier: trimmed,
        password,
        rememberMe,
      });
      router.replace("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`w-full rounded-2xl border border-slate-200 bg-white shadow-xl ${
        compact ? "p-6 sm:p-7" : "max-w-md p-7 sm:p-9"
      }`}
    >
      {compact ? (
        <div>
          <h2 className="text-lg font-bold text-[#101D36]">Student Login</h2>
          <p className="mt-1 text-xs text-[#53647D]">
            Sign in to open your courses and dashboard.
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101D36] shadow-sm">
            <Image
              src="/icon-logo-wellfind.png"
              alt="Wellfind Academic"
              width={32}
              height={32}
              className="h-8 w-8 object-contain"
            />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#101D36]">
            Student Login
          </h1>
          <p className="mt-1.5 text-sm text-[#53647D]">
            Sign in to access your online courses and dashboard.
          </p>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {checkingSession && (
          <div className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-900">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Signing you back into your dashboard…</span>
          </div>
        )}
        <div>
          <label
            htmlFor={compact ? "hero-identifier" : "student-identifier"}
            className="block text-xs font-semibold text-[#344054]"
          >
            Username / Email or Phone
          </label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id={compact ? "hero-identifier" : "student-identifier"}
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student@example.com or 9876543210"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor={compact ? "hero-password" : "student-password"}
            className="block text-xs font-semibold text-[#344054]"
          >
            Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id={compact ? "hero-password" : "student-password"}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-10 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#101D36]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs">
          <label className="inline-flex items-center gap-2 text-[#53647D] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#101D36]"
            />
            Remember Me
          </label>
          <Link
            href="/forgot-password"
            className="font-semibold text-[#0F6F63] hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3154] disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-[#35D0BA]" />
              Logging in...
            </>
          ) : (
            <>
              Login
              <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
            </>
          )}
        </button>
      </form>

      {!compact && (
        <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-[#53647D]">
          <Link href="/" className="font-semibold text-[#101D36] hover:underline">
            Back to Student Portal Home
          </Link>
        </div>
      )}
    </div>
  );
}
