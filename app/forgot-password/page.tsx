import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description:
    "Reset your Wellfind Academic Student Portal password securely using Email OTP verification.",
  alternates: {
    canonical: "/forgot-password",
  },
};

export default function StudentForgotPasswordPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:py-16"
      >
        <ForgotPasswordForm />
      </main>
      <SiteFooter />
    </>
  );
}
