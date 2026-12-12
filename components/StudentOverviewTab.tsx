"use client";

import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  GraduationCap,
  PlayCircle,
  ShoppingBag,
  Sparkles,
  User,
} from "lucide-react";
import type { CourseEnrollment } from "@/lib/types";
import { formatDate } from "@/lib/lessonUtils";

interface StudentOverviewTabProps {
  studentName: string;
  enrolled: CourseEnrollment[];
  catalogCount: number;
  completedIds: string[];
  totalLessonsAcrossCourses: number;
  completedCount: number;
  activePlansCount: number;
  onOpenCourse: (enrollment: CourseEnrollment) => void;
  onSwitchTab: (
    tab: "dashboard" | "learning" | "catalog" | "profile"
  ) => void;
}

function formatStudyDuration(mins: number): string {
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function StudentOverviewTab({
  studentName,
  enrolled,
  catalogCount,
  completedIds,
  totalLessonsAcrossCourses,
  completedCount,
  activePlansCount,
  onOpenCourse,
  onSwitchTab,
}: StudentOverviewTabProps) {
  const overallPct =
    totalLessonsAcrossCourses > 0
      ? Math.round((completedCount / totalLessonsAcrossCourses) * 100)
      : 0;

  const totalMinutes = enrolled.reduce(
    (sum, e) =>
      sum +
      (e.lessons || []).reduce(
        (lsum, l) => lsum + Number(l.readingMinutes || 15),
        0
      ),
    0
  );
  const completedMinutes = enrolled.reduce(
    (sum, e) =>
      sum +
      (e.lessons || [])
        .filter((l) => completedIds.includes(String(l.id)))
        .reduce((lsum, l) => lsum + Number(l.readingMinutes || 15), 0),
    0
  );

  const primaryCourse =
    enrolled.find((e) => !e.isExpired && (e.lessons?.length || 0) > 0) ||
    enrolled[0] ||
    null;

  const primaryNextLesson = primaryCourse
    ? (primaryCourse.lessons || []).find(
        (l) => !completedIds.includes(String(l.id))
      ) || primaryCourse.lessons?.[0]
    : null;

  const remainingModules = Math.max(
    0,
    totalLessonsAcrossCourses - completedCount
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#1E3154] bg-gradient-to-br from-[#101D36] via-[#152645] to-[#0E2439] p-6 text-white shadow-lg sm:p-7">
        {/* Subtle Decorative Glow */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#35D0BA]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#35D0BA]/30 bg-[#1B2B47]/90 px-3 py-1 text-[11px] font-semibold text-[#35D0BA]">
              <Sparkles className="h-3.5 w-3.5" />
              Student Learning Overview
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome back, {studentName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              {primaryNextLesson
                ? `Up next: ${primaryNextLesson.title} — pick up right where you left off.`
                : "Track your course progress, study notes, and learning milestones at a glance."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {primaryCourse ? (
              <button
                type="button"
                onClick={() => onOpenCourse(primaryCourse)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#35D0BA] px-4 py-2.5 text-xs font-extrabold text-[#101D36] shadow-sm transition hover:bg-[#49DFCA]"
              >
                <PlayCircle className="h-4 w-4" />
                {completedCount > 0 ? "Resume Learning" : "Start Learning"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSwitchTab("catalog")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#35D0BA] px-4 py-2.5 text-xs font-extrabold text-[#101D36] shadow-sm transition hover:bg-[#49DFCA]"
              >
                <ShoppingBag className="h-4 w-4" />
                Browse Courses
              </button>
            )}
            <button
              type="button"
              onClick={() => onSwitchTab("catalog")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/15"
            >
              <ShoppingBag className="h-4 w-4 text-[#35D0BA]" />
              Explore Catalog
            </button>
          </div>
        </div>
      </div>

      {/* KPI Analysis Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#53647D]">
              Enrolled Courses
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#101D36]/5 text-[#101D36]">
              <BookOpen className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-[#101D36]">
            {enrolled.length}
          </div>
          <div className="mt-1 text-xs text-[#53647D]">
            <span className="font-semibold text-emerald-700">
              {activePlansCount} active
            </span>{" "}
            · {enrolled.length - activePlansCount} expired
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#53647D]">
              Overall Progress
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-[#0F6F63]">
              <BarChart3 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-[#101D36]">
              {overallPct}%
            </span>
            <span className="text-[11px] font-semibold text-[#53647D]">
              {remainingModules} left
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#35D0BA] transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#53647D]">
              Modules Completed
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-[#101D36]">
            {completedCount}{" "}
            <span className="text-base font-bold text-slate-400">
              / {totalLessonsAcrossCourses}
            </span>
          </div>
          <div className="mt-1 text-xs text-[#53647D]">
            Across all enrolled courses
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#53647D]">
              Study Time Logged
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 text-2xl font-extrabold text-[#101D36]">
            {formatStudyDuration(completedMinutes)}
          </div>
          <div className="mt-1 text-xs text-[#53647D]">
            of {formatStudyDuration(totalMinutes)} total syllabus
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Course-by-Course Progress Analysis */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-extrabold text-[#101D36]">
                Course Progress Analysis
              </h2>
              <p className="text-xs text-[#53647D]">
                Module completion, next lesson, and plan validity for your enrolled courses
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSwitchTab("learning")}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0F6F63] hover:underline"
            >
              View All Courses
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {enrolled.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101D36]/5 text-[#101D36]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#101D36]">
                You have no active course enrollments yet.
              </p>
              <p className="mt-1 text-xs text-[#53647D]">
                Explore structured skill courses to start building your learning roadmap.
              </p>
              <button
                type="button"
                onClick={() => onSwitchTab("catalog")}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#101D36] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1E3154]"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-[#35D0BA]" />
                Explore Skill Courses
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolled.map((enr) => {
                const total = enr.lessons?.length || 0;
                const done = (enr.lessons || []).filter((l) =>
                  (enr.completedLessonIds || completedIds).includes(String(l.id))
                ).length;
                const fallbackPct = total > 0 ? Math.round((done / total) * 100) : 0;
                const pct =
                  typeof enr.completionPercent === "number"
                    ? enr.completionPercent
                    : fallbackPct;
                const nextLesson =
                  (enr.lessons || []).find(
                    (l) => !completedIds.includes(String(l.id))
                  ) || enr.lessons?.[0];
                const courseCategory = enr.course?.category;
                const skillLevel = enr.course?.skillLevel;

                return (
                  <div
                    key={enr.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-[#35D0BA]/60 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-extrabold text-[#101D36]">
                            {enr.course?.title ||
                              enr.courseTitle ||
                              "Skill Course"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              enr.isExpired
                                ? "bg-red-100 text-red-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {enr.isExpired ? "Expired" : "Active"}
                          </span>
                          {courseCategory && (
                            <span className="rounded-full bg-[#101D36]/5 px-2 py-0.5 text-[10px] font-semibold text-[#344054]">
                              {courseCategory}
                            </span>
                          )}
                          {skillLevel && (
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                              {skillLevel}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#53647D]">
                          <span className="font-medium text-[#344054]">
                            {done} of {total} modules ({pct}%)
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" />
                            {enr.expiresAt
                              ? `Valid until ${formatDate(enr.expiresAt)}`
                              : "Lifetime Access"}
                          </span>
                          {typeof enr.daysRemaining === "number" &&
                            !enr.isExpired && (
                              <span className="text-[11px] font-semibold text-[#0F6F63]">
                                {enr.daysRemaining} days left
                              </span>
                            )}
                        </div>

                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-[#35D0BA] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        {nextLesson && !enr.isExpired && (
                          <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-200/70 bg-white px-3 py-2 text-xs">
                            <Award className="h-3.5 w-3.5 shrink-0 text-[#0F6F63]" />
                            <span className="truncate text-[#53647D]">
                              <strong className="font-semibold text-[#101D36]">
                                {pct === 100 ? "Completed:" : "Next module:"}
                              </strong>{" "}
                              {nextLesson.title}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center sm:pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenCourse(enr)}
                          disabled={enr.isExpired}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#101D36] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E3154] disabled:opacity-50 sm:w-auto"
                        >
                          <PlayCircle className="h-3.5 w-3.5 text-[#35D0BA]" />
                          {enr.isExpired
                            ? "Expired"
                            : done > 0
                              ? "Continue"
                              : "Start"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Quick Access & Catalog Discovery */}
        <div className="space-y-5 lg:col-span-4">
          {/* Quick Navigation Panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-extrabold text-[#101D36]">
              Quick Shortcuts
            </h2>
            <p className="mt-0.5 text-xs text-[#53647D]">
              Jump directly to any workspace section
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => onSwitchTab("learning")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-left transition hover:border-[#35D0BA] hover:bg-white"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101D36] text-[#35D0BA]">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#101D36]">
                      My Courses
                    </div>
                    <div className="text-[11px] text-[#53647D]">
                      {enrolled.length} enrolled
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onSwitchTab("catalog")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-left transition hover:border-[#35D0BA] hover:bg-white"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#101D36]">
                      Explore Catalog
                    </div>
                    <div className="text-[11px] text-[#53647D]">
                      {catalogCount} courses available
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={() => onSwitchTab("profile")}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-left transition hover:border-[#35D0BA] hover:bg-white"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                    <User className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#101D36]">
                      My Profile
                    </div>
                    <div className="text-[11px] text-[#53647D]">
                      Account &amp; security
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Catalog Discovery Card */}
          <div className="rounded-2xl border border-[#1E3154]/15 bg-gradient-to-br from-[#101D36] to-[#1A2D4F] p-5 text-white shadow-sm">
            <div className="flex items-center gap-2 text-xs font-bold text-[#35D0BA]">
              <Compass className="h-4 w-4" />
              Skill Growth Catalog
            </div>
            <h3 className="mt-2 text-sm font-extrabold">
              Keep expanding your skills
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Browse {catalogCount} structured courses with video lessons,
              detailed notes, and practice questions.
            </p>
            <button
              type="button"
              onClick={() => onSwitchTab("catalog")}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#35D0BA] px-4 py-2 text-xs font-extrabold text-[#101D36] transition hover:bg-[#49DFCA]"
            >
              Browse Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
