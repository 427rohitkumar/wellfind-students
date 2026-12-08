"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Clock, Search, X } from "lucide-react";
import type { CourseEnrollment, CourseLesson } from "@/lib/types";

interface ModuleSearchBarProps {
  enrolled: CourseEnrollment[];
  completedIds: string[];
  onSelectLesson: (enrollment: CourseEnrollment, lesson: CourseLesson) => void;
  className?: string;
}

interface IndexedModule {
  enrollment: CourseEnrollment;
  lesson: CourseLesson;
  indexInCourse: number;
  courseTitle: string;
  titleLower: string;
  metaLower: string;
  bodyText: string;
  bodyLower: string;
}

function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function getMatchSnippet(bodyText: string, queryToken: string): string {
  if (!bodyText || !queryToken) return "";
  const idx = bodyText.toLowerCase().indexOf(queryToken);
  if (idx < 0) return "";
  const start = Math.max(0, idx - 36);
  const end = Math.min(bodyText.length, idx + queryToken.length + 64);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < bodyText.length ? "…" : "";
  return `${prefix}${bodyText.slice(start, end)}${suffix}`;
}

export function ModuleSearchBar({
  enrolled,
  completedIds,
  onSelectLesson,
  className = "relative w-full",
}: ModuleSearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const indexedModules = useMemo<IndexedModule[]>(() => {
    const items: IndexedModule[] = [];
    for (const enrollment of enrolled) {
      const courseTitle =
        enrollment.course?.title || enrollment.courseTitle || "Skill Course";
      (enrollment.lessons || []).forEach((lesson, idx) => {
        const metaParts = [
          courseTitle,
          lesson.chapterNumber != null ? `module ${lesson.chapterNumber}` : "",
          lesson.chapterTitle || "",
          lesson.summary || "",
          lesson.intro || "",
          ...(lesson.learnPoints || []),
          ...(lesson.keyPoints || []),
        ];
        const bodyText = stripHtml(lesson.body);
        items.push({
          enrollment,
          lesson,
          indexInCourse: idx,
          courseTitle,
          titleLower: (lesson.title || "").toLowerCase(),
          metaLower: metaParts.join(" ").toLowerCase(),
          bodyText,
          bodyLower: bodyText.toLowerCase(),
        });
      });
    }
    return items;
  }, [enrolled]);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return indexedModules.slice(0, 8).map((item) => ({
        item,
        snippet: item.lesson.summary || item.courseTitle,
        score: 0,
      }));
    }

    const tokens = trimmed.split(/\s+/).filter(Boolean);
    const scored: { item: IndexedModule; snippet: string; score: number }[] =
      [];

    for (const item of indexedModules) {
      let score = 0;
      let allMatch = true;
      let matchedBodyToken = "";

      for (const tok of tokens) {
        if (item.titleLower.includes(tok)) {
          score += 10;
        } else if (item.metaLower.includes(tok)) {
          score += 5;
        } else if (item.bodyLower.includes(tok)) {
          score += 2;
          if (!matchedBodyToken) matchedBodyToken = tok;
        } else {
          allMatch = false;
          break;
        }
      }

      if (allMatch) {
        const snippet = matchedBodyToken
          ? getMatchSnippet(item.bodyText, matchedBodyToken)
          : item.lesson.summary || item.courseTitle;
        scored.push({ item, snippet, score });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12);
  }, [indexedModules, query]);

  // Global "/" shortcut to focus search bar
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      inputRef.current?.focus();
      setOpen(true);
    };

    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => document.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const handleChoose = (item: IndexedModule) => {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    onSelectLesson(item.enrollment, item.lesson);
  };

  const clampedIndex =
    results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  return (
    <div ref={containerRef} className={className}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              setQuery("");
              inputRef.current?.blur();
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((prev) =>
                results.length > 0 ? (prev + 1) % results.length : 0
              );
              return;
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setOpen(true);
              setActiveIndex((prev) =>
                results.length > 0
                  ? (prev - 1 + results.length) % results.length
                  : 0
              );
              return;
            }
            if (e.key === "Enter" && open && results[clampedIndex]) {
              e.preventDefault();
              handleChoose(results[clampedIndex].item);
            }
          }}
          placeholder="Search modules, topics, or keywords..."
          aria-label="Search course modules"
          className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2 pl-9 pr-10 text-xs font-medium text-[#101D36] placeholder:text-slate-400 transition focus:border-[#35D0BA] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#35D0BA]/20"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 rounded-md p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-[#101D36]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd
            title="Press / to search"
            className="pointer-events-none absolute right-2.5 hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-400 shadow-2xs sm:inline-block"
          >
            /
          </kbd>
        )}
      </div>

      {open && (
        <div className="wf-thin-scroll absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ring-1 ring-slate-900/5 sm:left-auto sm:w-[400px]">
          <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#53647D]">
            <span>
              {query.trim()
                ? `${results.length} matching ${results.length === 1 ? "module" : "modules"}`
                : "Jump to Module"}
            </span>
            <span className="hidden sm:inline text-[10px] font-medium normal-case text-slate-400">
              ↑↓ navigate · Enter open · Esc close
            </span>
          </div>

          {results.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[#53647D]">
              No modules found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map(({ item, snippet }, idx) => {
                const isDone = completedIds.includes(String(item.lesson.id));
                const isHighlighted = idx === clampedIndex;
                return (
                  <button
                    key={`${item.enrollment.id}-${item.lesson.id}`}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleChoose(item)}
                    className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isHighlighted
                        ? "bg-[#F0FDFA] ring-1 ring-[#35D0BA]/50"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        isDone
                          ? "bg-[#35D0BA] text-[#101D36]"
                          : "bg-[#101D36]/10 text-[#101D36]"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        item.indexInCourse + 1
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-[#101D36]">
                          {item.lesson.title}
                        </p>
                        {item.lesson.readingMinutes && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#53647D]">
                            <Clock className="h-3 w-3" />
                            {item.lesson.readingMinutes}m
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#53647D]">
                        <span className="font-semibold text-[#0F6F63]">
                          {item.courseTitle}
                        </span>
                        {snippet && snippet !== item.courseTitle
                          ? ` · ${snippet}`
                          : ""}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
