import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Student Login",
  description:
    "Sign in to students.wellfindacademic.com to access your online courses, study modules, videos, and learning progress.",
  alternates: {
    canonical: "/login",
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
