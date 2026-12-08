import { siteConfig } from "@/config/site";
import type { CourseLesson, LessonSection } from "./types";

export function formatDate(iso?: string | null): string {
  if (!iso) return "Lifetime";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatInr(amount?: number | null): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "Free";
  return `₹${num.toLocaleString("en-IN")}`;
}

export function getYoutubeEmbedUrl(url?: string | null): string {
  if (!url) return "";
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{6,})/
  );
  return match ? `https://www.youtube.com/embed/${match[1]}` : "";
}

export function withApiImages(html?: string | null): string {
  if (!html) return "";
  return html.replace(
    /src=(["'])\/(api\/[^"']+)\1/gi,
    `src=$1${siteConfig.apiUrl}/$2$1`
  );
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return `${siteConfig.apiUrl}${url}`;
  return url;
}

const PROGRESS_KEY_PREFIX = "wf_student_completed_lessons_";

export function getCompletedLessonIds(userId: string | number): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${PROGRESS_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleCompletedLessonId(
  userId: string | number,
  lessonId: string | number
): string[] {
  const idStr = String(lessonId);
  const current = new Set(getCompletedLessonIds(userId));
  if (current.has(idStr)) {
    current.delete(idStr);
  } else {
    current.add(idStr);
  }
  const next = Array.from(current);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      `${PROGRESS_KEY_PREFIX}${userId}`,
      JSON.stringify(next)
    );
  }
  return next;
}

const PRACTICE_KEY_PREFIX = "wf_student_practice_progress_";

/**
 * Nested map: courseId -> lessonId -> array of completed question keys.
 */
export type PracticeProgressMap = Record<string, Record<string, string[]>>;

export function getPracticeProgress(
  userId: string | number
): PracticeProgressMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(`${PRACTICE_KEY_PREFIX}${userId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as PracticeProgressMap)
      : {};
  } catch {
    return {};
  }
}

export function getLessonCompletedQuestions(
  progress: PracticeProgressMap,
  courseId: string | number,
  lessonId: string | number
): string[] {
  return progress[String(courseId)]?.[String(lessonId)] || [];
}

export function togglePracticeQuestion(
  userId: string | number,
  courseId: string | number,
  lessonId: string | number,
  questionKey: string
): PracticeProgressMap {
  const cKey = String(courseId);
  const lKey = String(lessonId);
  const current = getPracticeProgress(userId);
  const courseMap = { ...(current[cKey] || {}) };
  const set = new Set(courseMap[lKey] || []);

  if (set.has(questionKey)) {
    set.delete(questionKey);
  } else {
    set.add(questionKey);
  }

  courseMap[lKey] = Array.from(set);
  const next: PracticeProgressMap = {
    ...current,
    [cKey]: courseMap,
  };

  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      `${PRACTICE_KEY_PREFIX}${userId}`,
      JSON.stringify(next)
    );
  }
  return next;
}

/**
 * Splits a single HTML body into topic sections (slides) using <h2> or <h3> boundaries
 * when explicit sections are not stored yet.
 */
export function splitHtmlIntoSections(
  html?: string | null,
  fallbackTitle = "Overview"
): LessonSection[] {
  const raw = String(html || "").trim();
  if (!raw) return [];

  if (typeof DOMParser !== "undefined") {
    try {
      const parsed = new DOMParser().parseFromString(
        `<div>${raw}</div>`,
        "text/html"
      );
      const root = parsed.body.firstElementChild;
      if (root) {
        const children = Array.from(root.childNodes);
        const h2Count = children.filter((n) => n.nodeName === "H2").length;
        const h3Count = children.filter((n) => n.nodeName === "H3").length;
        const splitTag = h2Count >= 2 ? "H2" : h3Count >= 2 ? "H3" : null;

        if (splitTag) {
          const sections: LessonSection[] = [];
          let currentTitle = fallbackTitle;
          let currentNodes: ChildNode[] = [];

          const flush = () => {
            const body = currentNodes
              .map((n) =>
                n.nodeType === 1
                  ? (n as Element).outerHTML
                  : n.textContent || ""
              )
              .join("")
              .trim();
            if (body) {
              sections.push({
                id: `sec-${sections.length + 1}`,
                title: currentTitle || `Section ${sections.length + 1}`,
                body,
              });
            }
          };

          for (const node of children) {
            if (node.nodeName === splitTag) {
              flush();
              currentTitle =
                (node.textContent || "").trim() ||
                `Section ${sections.length + 1}`;
              currentNodes = [];
            } else {
              currentNodes.push(node);
            }
          }
          flush();
          if (sections.length > 0) return sections;
        }
      }
    } catch {
      // Fallback to single section below
    }
  }

  return [{ id: "sec-1", title: fallbackTitle, body: raw }];
}

export function getLessonSections(lesson?: CourseLesson | null): LessonSection[] {
  if (!lesson) return [];
  const baseSections =
    Array.isArray(lesson.sections) && lesson.sections.length > 0
      ? [...lesson.sections]
      : splitHtmlIntoSections(lesson.body, lesson.title || "Overview");

  if (
    Array.isArray(lesson.practiceQuestions) &&
    lesson.practiceQuestions.length > 0
  ) {
    baseSections.push({
      id: "sec-practice-questions",
      title: "Practice Questions",
      body: "",
      isQuestionsSection: true,
    });
  }

  return baseSections;
}
