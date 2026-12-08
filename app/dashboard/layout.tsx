import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Dashboard",
  description: "Your Wellfind Academic online courses and learning workspace.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
