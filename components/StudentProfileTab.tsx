"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import type { CourseEnrollment, StudentUser } from "@/lib/types";
import {
  removeStudentAvatar,
  updateStudentProfile,
  uploadStudentAvatar,
} from "@/lib/api";
import { formatDate, formatInr, resolveMediaUrl } from "@/lib/lessonUtils";

interface StudentProfileTabProps {
  user: StudentUser | null;
  enrolled: CourseEnrollment[];
  onUserUpdated: (user: StudentUser) => void;
  onLogout: () => void;
}

export function StudentProfileTab({
  user,
  enrolled,
  onUserUpdated,
  onLogout,
}: StudentProfileTabProps) {
  const [fullName, setFullName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initials = (user?.name || user?.email || "S")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const avatarUrl =
    user?.avatar && !avatarLoadError ? resolveMediaUrl(user.avatar) : "";

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Profile photo must be a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Profile photo must be 5 MB or smaller.");
      return;
    }

    setUploadingAvatar(true);
    try {
      const nextAvatar = await uploadStudentAvatar(file);
      setAvatarLoadError(false);
      if (user) {
        onUserUpdated({ ...user, avatar: nextAvatar });
      }
      setSuccess("Profile photo updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload profile photo."
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user?.avatar) return;
    setError("");
    setSuccess("");
    setUploadingAvatar(true);
    try {
      await removeStudentAvatar();
      setAvatarLoadError(false);
      onUserUpdated({ ...user, avatar: null });
      setSuccess("Profile photo removed.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove profile photo."
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!fullName.trim()) {
      setError("Full name is required.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateStudentProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
      });
      onUserUpdated(updated);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#101D36]">
          My Student Profile
        </h1>
        <p className="mt-1 text-sm text-[#53647D]">
          Manage your personal details, password security, and enrolled course billing history.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Profile Edit Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={user?.name || "Student profile"}
                    onError={() => setAvatarLoadError(true)}
                    className="h-16 w-16 rounded-2xl border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#101D36] text-lg font-extrabold text-[#35D0BA]">
                    {initials}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  title="Change profile photo"
                  aria-label="Change profile photo"
                  className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#35D0BA] text-[#101D36] shadow-sm transition hover:bg-[#49DFCA] disabled:opacity-60"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div>
                <h2 className="text-lg font-extrabold text-[#101D36]">
                  {user?.name || "Wellfind Student"}
                </h2>
                <p className="text-xs text-[#53647D]">{user?.email}</p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  {user?.status === "active"
                    ? "Active Student Account"
                    : user?.status || "Active"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#101D36] transition hover:bg-slate-100 disabled:opacity-60"
              >
                <Camera className="h-3.5 w-3.5 text-[#0F6F63]" />
                {user?.avatar ? "Change Photo" : "Upload Photo"}
              </button>
              {user?.avatar && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  disabled={uploadingAvatar}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-[#53647D]">
            Profile photo: JPG, PNG or WebP (max 5 MB).
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-[#344054]"
              >
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#101D36] focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold text-[#344054]"
              >
                Registered Email ID (Login ID)
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 py-2.5 pl-9 pr-3 text-sm text-slate-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-xs font-semibold text-[#344054]"
              >
                Phone Number
              </label>
              <div className="relative mt-1.5">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-[#101D36] focus:border-[#35D0BA] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#101D36] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E3154] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#35D0BA]" />
                ) : (
                  <Save className="h-4 w-4 text-[#35D0BA]" />
                )}
                Save Profile Changes
              </button>
            </div>
          </form>
        </div>

        {/* Right: Security & Session */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#101D36]">
              <KeyRound className="h-4 w-4 text-[#0F6F63]" />
              Password &amp; Security
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#53647D]">
              Logged in with a temporary password? Reset your password securely anytime using Email OTP verification.
            </p>
            <Link
              href="/forgot-password"
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#101D36] bg-[#101D36] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E3154]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#35D0BA]" />
              Change / Reset Password via OTP
            </Link>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-extrabold text-[#101D36]">
              Session &amp; Sign Out
            </h3>
            <p className="mt-1.5 text-xs text-[#53647D]">
              Sign out from your Wellfind Academic Student Portal session on this device.
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Enrolled Courses & Receipts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-extrabold text-[#101D36]">
          Enrolled Courses &amp; Payment History ({enrolled.length})
        </h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[#53647D]">
                <th className="py-2.5 pr-4 font-bold">Course</th>
                <th className="py-2.5 pr-4 font-bold">Amount</th>
                <th className="py-2.5 pr-4 font-bold">Purchased On</th>
                <th className="py-2.5 pr-4 font-bold">Valid Until</th>
                <th className="py-2.5 font-bold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrolled.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#53647D]">
                    No course enrollments found for this account yet.
                  </td>
                </tr>
              ) : (
                enrolled.map((enr) => (
                  <tr key={enr.id}>
                    <td className="py-3 pr-4 font-bold text-[#101D36]">
                      {enr.course?.title || enr.courseTitle || `Course #${enr.courseId}`}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#101D36]">
                      {formatInr(enr.amountPaid || 0)}
                    </td>
                    <td className="py-3 pr-4 text-[#53647D]">
                      {formatDate(enr.purchasedAt)}
                    </td>
                    <td className="py-3 pr-4 text-[#53647D]">
                      {enr.expiresAt ? formatDate(enr.expiresAt) : "Lifetime Access"}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          enr.isExpired
                            ? "bg-red-100 text-red-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {enr.isExpired ? "Expired" : "Active"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
