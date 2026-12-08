"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  requestPasswordResetOtp,
  resetStudentPassword,
  verifyPasswordResetOtp,
} from "@/lib/api";

type Step = "email" | "otp" | "reset" | "done";

export function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetAuthToken, setResetAuthToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSendOtp = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setError("");
    setInfo("");
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordResetOtp(trimmed);
      setInfo(
        res?.message ||
          "If an account with that email exists, a 4-digit OTP has been sent."
      );
      setCooldown(60);
      setStep("otp");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send OTP right now."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    const cleanedOtp = otp.replace(/\D/g, "");
    if (cleanedOtp.length !== 4) {
      setError("Please enter the 4-digit OTP sent to your email.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyPasswordResetOtp(email, cleanedOtp);
      if (!res?.resetAuthToken) {
        throw new Error("Could not verify OTP. Please try again.");
      }
      setResetAuthToken(res.resetAuthToken);
      setInfo("OTP verified! Now set your new password.");
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid or expired OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetStudentPassword(resetAuthToken, password);
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reset password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl sm:p-9">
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
          Reset Password
        </h1>
        <p className="mt-1.5 text-sm text-[#53647D]">
          {step === "email" &&
            "Enter your registered email to receive a 4-digit verification OTP."}
          {step === "otp" && `Enter the 4-digit OTP sent to ${email}.`}
          {step === "reset" &&
            "Create a strong new password for your Student Portal account."}
          {step === "done" && "Your password has been updated successfully."}
        </p>
      </div>

      {/* Step indicator */}
      {step !== "done" && (
        <div className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold">
          {(["email", "otp", "reset"] as const).map((s, idx) => {
            const active = step === s;
            const passed =
              (step === "otp" && idx === 0) ||
              (step === "reset" && idx < 2);
            return (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                    active
                      ? "bg-[#101D36] text-white"
                      : passed
                        ? "bg-[#35D0BA] text-[#101D36]"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {idx + 1}
                </span>
                {idx < 2 && <span className="h-px w-6 bg-slate-200" />}
              </div>
            );
          })}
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

      {info && !error && step !== "done" && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{info}</span>
        </div>
      )}

      {step === "email" && (
        <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reset-email"
              className="block text-xs font-semibold text-[#344054]"
            >
              Registered Email ID
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@example.com"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                disabled={loading}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3154] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#35D0BA]" />
                Sending OTP...
              </>
            ) : (
              <>
                Send 4-Digit OTP
                <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
              </>
            )}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reset-otp"
              className="block text-xs font-semibold text-[#344054]"
            >
              4-Digit OTP
            </label>
            <div className="relative mt-1.5">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="1234"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-center font-mono text-lg tracking-[0.4em] text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                disabled={loading}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3154] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#35D0BA]" />
                Verifying OTP...
              </>
            ) : (
              <>
                Verify OTP
                <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
              </>
            )}
          </button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
                setError("");
                setInfo("");
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#53647D] hover:text-[#101D36]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change email
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={() => handleSendOtp()}
              className="font-semibold text-[#0F6F63] hover:underline disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-[#344054]"
            >
              New Password (min. 8 characters)
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-10 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                disabled={loading}
                required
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

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-xs font-semibold text-[#344054]"
            >
              Confirm New Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                disabled={loading}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3154] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#35D0BA]" />
                Updating Password...
              </>
            ) : (
              <>
                Save New Password
                <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
              </>
            )}
          </button>
        </form>
      )}

      {step === "done" && (
        <div className="mt-6 space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-[#53647D]">
            You can now sign in to your Wellfind Academic Student Portal with your new password.
          </p>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#101D36] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E3154]"
          >
            Proceed to Student Login
            <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
          </Link>
        </div>
      )}

      {step !== "done" && (
        <div className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-[#53647D]">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#101D36] hover:underline"
          >
            Back to Login
          </Link>
        </div>
      )}
    </div>
  );
}
