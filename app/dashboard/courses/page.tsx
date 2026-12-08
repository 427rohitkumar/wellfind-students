import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default function StudentCoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading your courses…
        </div>
      }
    >
      <DashboardWorkspace initialTab="learning" />
    </Suspense>
  );
}
