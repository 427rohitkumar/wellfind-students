import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

export default function StudentPlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading Code Playground…
        </div>
      }
    >
      <DashboardWorkspace initialTab="playground" />
    </Suspense>
  );
}
