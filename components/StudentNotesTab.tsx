"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  PlayCircle,
  Search,
} from "lucide-react";
import type { CourseEnrollment, CourseLesson } from "@/lib/types";
import { LessonHtmlBody } from "./LessonHtmlBody";

interface StudentNotesTabProps {
  enrolled: CourseEnrollment[];
  completedIds: string[];
  onOpenLessonInPlayer: (enrollment: CourseEnrollment, lesson: CourseLesson) => void;
}

interface NoteItem {
  enrollment: CourseEnrollment;
  courseTitle: string;
  lesson: CourseLesson;
}

export function StudentNotesTab({
  enrolled,
  completedIds,
  onOpenLessonInPlayer,
}: StudentNotesTabProps) {
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const allNotes = useMemo<NoteItem[]>(() => {
    const items: NoteItem[] = [];
    for (const enr of enrolled) {
      if (enr.isExpired) continue;
      const courseTitle =
        enr.course?.title || enr.courseTitle || `Course #${enr.courseId}`;
      for (const lesson of enr.lessons || []) {
        items.push({ enrollment: enr, courseTitle, lesson });
      }
    }
    return items;
  }, [enrolled]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allNotes.filter((item) => {
      if (
        courseFilter !== "all" &&
        String(item.enrollment.id) !== courseFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.lesson.title.toLowerCase().includes(q) ||
        (item.lesson.chapterTitle || "").toLowerCase().includes(q) ||
        (item.lesson.summary || "").toLowerCase().includes(q) ||
        item.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [allNotes, courseFilter, search]);

  const activeNote =
    filteredNotes.find((n) => String(n.lesson.id) === selectedLessonId) ||
    filteredNotes[0] ||
    null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-[#101D36]">
            Course Notes &amp; Study Material
          </h1>
          <p className="mt-1 text-sm text-[#53647D]">
            Read structured module notes and reference guides from all your active courses.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes by module title, chapter, or keyword..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-[#101D36] placeholder:text-slate-400 focus:border-[#35D0BA] focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-[#101D36] focus:border-[#35D0BA] focus:bg-white focus:outline-none sm:w-64"
        >
          <option value="all">All Enrolled Courses ({enrolled.length})</option>
          {enrolled
            .filter((e) => !e.isExpired)
            .map((e) => (
              <option key={e.id} value={String(e.id)}>
                {e.course?.title || e.courseTitle || `Course #${e.courseId}`}
              </option>
            ))}
        </select>
      </div>

      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-[#101D36]">
            No notes available for the current selection
          </p>
          <p className="mt-1 text-xs text-[#53647D]">
            Notes from your active enrolled courses will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Notes List */}
          <aside className="lg:col-span-4">
            <div className="max-h-[70vh] space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              {filteredNotes.map((item, idx) => {
                const isSelected =
                  activeNote &&
                  String(activeNote.lesson.id) === String(item.lesson.id);
                const isDone = completedIds.includes(String(item.lesson.id));
                return (
                  <button
                    key={`${item.enrollment.id}-${item.lesson.id}`}
                    type="button"
                    onClick={() => setSelectedLessonId(String(item.lesson.id))}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-[#35D0BA] bg-[#101D36] text-white"
                        : "border-slate-200 bg-slate-50/70 text-[#101D36] hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`truncate font-semibold ${
                          isSelected ? "text-[#35D0BA]" : "text-[#0F6F63]"
                        }`}
                      >
                        {item.courseTitle}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      )}
                    </div>
                    <div className="mt-1 text-xs font-bold">
                      {item.lesson.chapterNumber || idx + 1}. {item.lesson.title}
                    </div>
                    {item.lesson.readingMinutes && (
                      <div
                        className={`mt-1 inline-flex items-center gap-1 text-[11px] ${
                          isSelected ? "text-slate-300" : "text-[#53647D]"
                        }`}
                      >
                        <Clock className="h-3 w-3" />
                        {item.lesson.readingMinutes} min read
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Notes Reader */}
          <section className="lg:col-span-8">
            {activeNote && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F6F63]">
                      <BookOpen className="h-3.5 w-3.5" />
                      {activeNote.courseTitle}
                    </div>
                    <h2 className="mt-1 text-xl font-extrabold text-[#101D36]">
                      {activeNote.lesson.title}
                    </h2>
                    {activeNote.lesson.summary && (
                      <p className="mt-1.5 text-sm text-[#53647D]">
                        {activeNote.lesson.summary}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenLessonInPlayer(
                        activeNote.enrollment,
                        activeNote.lesson
                      )
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#101D36] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1E3154]"
                  >
                    <PlayCircle className="h-4 w-4 text-[#35D0BA]" />
                    Open Video &amp; Quiz
                  </button>
                </div>

                {activeNote.lesson.intro && (
                  <p className="mt-4 text-sm leading-relaxed text-[#344054]">
                    {activeNote.lesson.intro}
                  </p>
                )}

                {Array.isArray(activeNote.lesson.learnPoints) &&
                  activeNote.lesson.learnPoints.length > 0 && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                        What You Will Learn
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#101D36]">
                        {activeNote.lesson.learnPoints.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {activeNote.lesson.body ? (
                  <LessonHtmlBody
                    html={activeNote.lesson.body}
                    className="wf-lesson-prose mt-5 max-w-none text-sm leading-relaxed"
                  />
                ) : (
                  !activeNote.lesson.intro && (
                    <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-[#53647D]">
                      Detailed written notes are not attached to this module yet. Use{" "}
                      <strong>Open Video &amp; Quiz</strong> to study this lesson.
                    </div>
                  )
                )}

                {Array.isArray(activeNote.lesson.keyPoints) &&
                  activeNote.lesson.keyPoints.length > 0 && (
                    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-[#101D36]">
                        Key Takeaways
                      </div>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#344054]">
                        {activeNote.lesson.keyPoints.map((pt, idx) => (
                          <li key={idx}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
