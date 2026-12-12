export interface StudentUser {
  id: number | string;
  email: string;
  name?: string | null;
  phone?: string | null;
  role?: string;
  roles?: string[];
  status?: string;
  avatar?: string | null;
}

export interface PracticeQuestion {
  id?: string;
  type?: string;
  mcqMode?: "static" | "dynamic";
  minWords?: number;
  text?: string;
  question?: string;
  prompt?: string;
  options?: string[];
  answer?: string;
  hint?: string;
  explanation?: string;
}

export interface QuestionSubmissionRecord {
  type: "mcq" | "short" | "long";
  mcqMode?: "static" | "dynamic";
  status: "completed";
  selectedOption?: string;
  isCorrect?: boolean;
  answerText?: string;
  wordCount?: number;
  minWords?: number;
  submittedAt: string;
}

export type QuestionSubmissionsMap = Record<
  string,
  Record<string, QuestionSubmissionRecord>
>;

export interface AudioSyncCue {
  start: number;
  end: number;
  text: string;
}

export interface LessonSection {
  id: string;
  title: string;
  body: string;
  hinglishBody?: string;
  summaryBody?: string;
  audioUrl?: string;
  audioSrtName?: string;
  audioSync?: AudioSyncCue[];
  playerUrl?: string;
  playerName?: string;
  isQuestionsSection?: boolean;
}

export interface CourseLesson {
  id: number | string;
  title: string;
  slug: string;
  contentType?: string;
  chapterNumber: number | null;
  chapterTitle: string;
  summary: string;
  intro?: string;
  learnPoints?: string[];
  keyPoints?: string[];
  sections?: LessonSection[] | null;
  body: string | null;
  youtubeUrl: string;
  playerUrl?: string;
  playerName?: string;
  readingMinutes: number | null;
  practiceQuestions: PracticeQuestion[] | null;
  courseName: string;
  courseCategory: string;
  updatedAt?: string;
}

export interface SkillCourse {
  id: number | string;
  title: string;
  slug?: string;
  category: string;
  mainCategory?: string;
  skillLevel?: string;
  instructorName?: string;
  durationLabel?: string;
  validityDays?: number;
  planName?: string;
  regularPrice?: number;
  salePrice?: number;
  effectivePrice?: number;
  razorpayEnabled?: boolean;
  thumbnail?: string | null;
  thumbnailUrl?: string | null;
  description?: string;
  toolsCovered?: string[];
  studyCourseName?: string;
  lessonCount?: number;
  isEnrolled?: boolean;
}

export interface CourseEnrollment {
  id: number | string;
  courseId: number | string;
  courseTitle?: string;
  amountPaid?: number;
  paymentStatus?: string;
  paymentGateway?: string;
  purchasedAt?: string;
  expiresAt?: string | null;
  isExpired: boolean;
  keepContentAfterExpiry?: boolean;
  classesEnded?: boolean;
  daysRemaining: number | null;
  status?: string;
  course: SkillCourse | null;
  studyCourse?: {
    courseName?: string;
    courseCategory?: string;
    description?: string;
    thumbnail?: string | null;
  } | null;
  lessons: CourseLesson[];
  totalLessons: number;
  completedLessonIds?: string[];
  questionSubmissions?: QuestionSubmissionsMap;
  completionPercent?: number;
  completedLessonsCount?: number;
  totalLessonsCount?: number;
  completedQuestionsCount?: number;
  totalQuestionsCount?: number;
  quizCorrectCount?: number;
  quizAttemptedCount?: number;
  lastLessonId?: string | null;
  lastActivityAt?: string | null;
  completedAt?: string | null;
}

export interface StudentCoursesResponse {
  enrolled: CourseEnrollment[];
  catalog: SkillCourse[];
}
