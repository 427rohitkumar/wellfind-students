import type { CourseEnrollment } from "./types";

export type PlaygroundLanguage = "c" | "cpp" | "python";

const CODING_CATEGORY_OR_KEYWORD_RE =
  /\b(coding|programming|programmer|developer|c\+\+|cpp|python|java|javascript|typescript|web\s*dev(?:elopment)?|full[\s-]*stack|front[\s-]*end|back[\s-]*end|dsa|data\s*structures|algorithms?|software|react|next\.?js|node\.?js|gcc|gdb|django|flask|pandas|numpy|sql|html|css)\b/i;

const C_LANGUAGE_RE =
  /(?:^|[\s(/\-_,])c\s+(?:programming|language|systems|basics|fundamentals|from\s+scratch)(?:$|[\s)/\-_,])/i;

/**
 * Returns true if the student has an accessible (paid & not strictly locked)
 * enrollment for a coding or programming course.
 *
 * Strictly excludes non-coding creative tracks (e.g. "AI & Video Editing",
 * "Design & UI/UX", "Vocational & Tech Skills") unless coding/programming
 * terms are explicitly present.
 */
export function isCodingEnrollment(enrollment: CourseEnrollment | null | undefined): boolean {
  if (!enrollment) return false;

  const isPaid = String(enrollment.paymentStatus || "").toLowerCase() === "paid";
  const hasContentAccess = !enrollment.isExpired || (enrollment.lessons?.length ?? 0) > 0;
  if (!isPaid || !hasContentAccess) {
    return false;
  }

  const course = enrollment.course;
  const haystacks = [
    course?.category || "",
    course?.title || "",
    course?.studyCourseName || "",
    enrollment.courseTitle || "",
    ...(course?.toolsCovered || []),
  ]
    .join(" | ")
    .trim();

  if (!haystacks) return false;

  return CODING_CATEGORY_OR_KEYWORD_RE.test(haystacks) || C_LANGUAGE_RE.test(haystacks);
}

export function getCodingEnrollments(enrollments: CourseEnrollment[]): CourseEnrollment[] {
  return enrollments.filter(isCodingEnrollment);
}

export function hasCodingCourseAccess(enrollments: CourseEnrollment[]): boolean {
  return enrollments.some(isCodingEnrollment);
}

export function inferLanguageForEnrollment(
  enrollment: CourseEnrollment | null | undefined
): PlaygroundLanguage {
  if (!enrollment) return "c";
  const text = [
    enrollment.course?.title || "",
    enrollment.course?.category || "",
    enrollment.course?.studyCourseName || "",
    enrollment.courseTitle || "",
    ...(enrollment.course?.toolsCovered || []),
  ].join(" ");

  if (/\bpython|django|flask|pandas|numpy\b/i.test(text)) {
    return "python";
  }
  if (/c\+\+|\bcpp\b/i.test(text)) {
    return "cpp";
  }
  if (C_LANGUAGE_RE.test(text) || /\bgcc|gdb\b/i.test(text)) {
    return "c";
  }
  return "python";
}

export function getDefaultLanguageForEnrollments(
  codingEnrollments: CourseEnrollment[]
): PlaygroundLanguage {
  if (codingEnrollments.length === 0) return "python";
  return inferLanguageForEnrollment(codingEnrollments[0]);
}
