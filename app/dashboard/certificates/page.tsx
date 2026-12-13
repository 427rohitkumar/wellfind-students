import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default function StudentCertificatesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading course certificates…
        </div>
      }
    >
      <DashboardWorkspace initialTab="certificates" />
    </Suspense>
  );
}
