import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";

async function CourseDetailContent({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  return <DashboardWorkspace initialTab="learning" initialCourseId={courseId} />;
}

export default function StudentCourseDetailPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#EAF0F8] text-sm font-semibold text-[#344054]">
          Loading course player…
        </div>
      }
    >
      <CourseDetailContent params={params} />
    </Suspense>
  );
}
