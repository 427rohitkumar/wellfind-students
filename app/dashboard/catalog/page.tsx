import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default function StudentCatalogPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading course catalog…
        </div>
      }
    >
      <DashboardWorkspace initialTab="catalog" />
    </Suspense>
  );
}
