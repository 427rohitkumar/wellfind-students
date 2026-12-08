import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: { absolute: "Wellfind Student Login | Login Portal for Wellfind Academic" },
  description:
    "Official Wellfind Academic Student Login Portal (students.wellfindacademic.com). Sign in with your student email, username, or phone to open your courses and dashboard.",
  keywords: [
    "Wellfind Academic Student Login",
    "Wellfind Student Login",
    "Login Portal for Wellfind",
    "Wellfind Academic login",
  ],
  alternates: {
    canonical: "/login",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    title: "Wellfind Student Login | Login Portal for Wellfind Academic",
    description:
      "Official Wellfind Academic Student Login Portal. Sign in to access your online courses, study modules, and learning progress.",
  },
};

export default function StudentLoginPage() {
  return (
    <>
      <SiteHeader />
      <main
        id="main-content"
        className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:py-16"
      >
        <LoginForm />
      </main>
      <SiteFooter />
    </>
  );
}
