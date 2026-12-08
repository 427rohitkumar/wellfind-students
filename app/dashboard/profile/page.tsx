import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default function StudentProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading student profile…
        </div>
      }
    >
      <DashboardWorkspace initialTab="profile" />
    </Suspense>
  );
}
