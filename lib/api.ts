import { siteConfig } from "@/config/site";
import type {
  QuestionSubmissionsMap,
  StudentCoursesResponse,
  StudentUser,
} from "./types";

const TOKEN_KEY = "wf_student_token";
const USER_KEY = "wf_student_user";
const REMEMBER_KEY = "wf_student_remember";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    window.localStorage.getItem(TOKEN_KEY) ||
    window.sessionStorage.getItem(TOKEN_KEY)
  );
}

export function getStoredUser(): StudentUser | null {
  if (typeof window === "undefined") return null;
  const raw =
    window.localStorage.getItem(USER_KEY) ||
    window.sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StudentUser;
  } catch {
    return null;
  }
}

export function setStoredSession(
  token: string,
  user: StudentUser,
  rememberMe?: boolean
): void {
  if (typeof window === "undefined") return;
  const persist =
    typeof rememberMe === "boolean"
      ? rememberMe
      : window.localStorage.getItem(REMEMBER_KEY) === "1" ||
        Boolean(window.localStorage.getItem(TOKEN_KEY));

  const primary = persist ? window.localStorage : window.sessionStorage;
  const secondary = persist ? window.sessionStorage : window.localStorage;

  secondary.removeItem(TOKEN_KEY);
  secondary.removeItem(USER_KEY);
  secondary.removeItem(REMEMBER_KEY);

  primary.setItem(TOKEN_KEY, token);
  primary.setItem(USER_KEY, JSON.stringify(user));
  primary.setItem(REMEMBER_KEY, persist ? "1" : "0");
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(REMEMBER_KEY);
  window.sessionStorage.removeItem(TOKEN_KEY);
  window.sessionStorage.removeItem(USER_KEY);
  window.sessionStorage.removeItem(REMEMBER_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${siteConfig.apiUrl}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data && (data.error || data.message)) ||
      `Request failed (${res.status})`;
    throw new ApiError(String(message), res.status);
  }
  return data as T;
}

export async function loginStudent(params: {
  identifier: string;
  password: string;
  rememberMe?: boolean;
}): Promise<{ token: string; user: StudentUser }> {
  const data = await apiRequest<{
    token: string;
    user: StudentUser;
    error?: string;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      identifier: params.identifier,
      password: params.password,
      rememberMe: Boolean(params.rememberMe),
    }),
  });

  if (!data?.token || !data?.user) {
    throw new ApiError("Invalid login response from server.", 500);
  }

  setStoredSession(data.token, data.user, params.rememberMe ?? true);
  return { token: data.token, user: data.user };
}

export async function fetchStudentMe(): Promise<StudentUser> {
  const data = await apiRequest<{ user: StudentUser }>("/api/auth/me");
  if (!data?.user) {
    throw new ApiError("Not authenticated.", 401);
  }
  const token = getStoredToken();
  if (token) setStoredSession(token, data.user);
  return data.user;
}

export async function updateStudentProfile(params: {
  fullName: string;
  phone?: string;
}): Promise<StudentUser> {
  const data = await apiRequest<{ user: StudentUser }>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify({
      fullName: params.fullName.trim(),
      phone: params.phone?.trim() || "",
    }),
  });
  if (!data?.user) {
    throw new ApiError("Could not update profile.", 500);
  }
  const token = getStoredToken();
  if (token) setStoredSession(token, data.user);
  return data.user;
}

export async function uploadStudentAvatar(file: File): Promise<string | null> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("purpose", "avatar");

  const res = await apiRequest<{
    avatar?: string | null;
    data?: { avatar?: string | null };
  }>("/api/uploads", {
    method: "POST",
    body: formData,
  });

  const avatar = res?.data?.avatar ?? res?.avatar ?? null;
  const token = getStoredToken();
  const currentUser = getStoredUser();
  if (token && currentUser) {
    setStoredSession(token, { ...currentUser, avatar });
  }
  return avatar;
}

export async function removeStudentAvatar(): Promise<void> {
  await apiRequest("/api/uploads/avatar", { method: "DELETE" });
  const token = getStoredToken();
  const currentUser = getStoredUser();
  if (token && currentUser) {
    setStoredSession(token, { ...currentUser, avatar: null });
  }
}

export async function logoutStudent(): Promise<void> {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
  } catch {
    // Ignore network/logout errors and clear local session anyway
  } finally {
    clearStoredSession();
  }
}

export async function requestPasswordResetOtp(
  email: string
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
}

export async function verifyPasswordResetOtp(
  email: string,
  otp: string
): Promise<{ resetAuthToken: string; message?: string }> {
  return apiRequest<{ resetAuthToken: string; message?: string }>(
    "/api/auth/verify-otp",
    {
      method: "POST",
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      }),
    }
  );
}

export async function resetStudentPassword(
  resetAuthToken: string,
  password: string
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ resetAuthToken, password }),
  });
}

export async function fetchStudentCourses(): Promise<StudentCoursesResponse> {
  const res = await apiRequest<{ data?: StudentCoursesResponse }>(
    "/api/student/courses"
  );
  return {
    enrolled: res?.data?.enrolled || [],
    catalog: res?.data?.catalog || [],
  };
}

export interface CourseProgressResponse {
  enrollmentId: number | string;
  courseId: string;
  completedLessonIds: string[];
  questionSubmissions: QuestionSubmissionsMap;
  completionPercent: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  completedQuestionsCount: number;
  totalQuestionsCount: number;
  quizCorrectCount: number;
  quizAttemptedCount: number;
  lastLessonId: string | null;
  lastActivityAt: string | null;
  completedAt: string | null;
}

export interface CourseProgressPayload {
  action: "submit_question" | "toggle_lesson" | "set_last_lesson" | "sync_legacy";
  lessonId?: string | number;
  questionKey?: string;
  selectedOption?: string;
  answerText?: string;
  markDone?: boolean;
  completedLessonIds?: Array<string | number>;
  practiceProgress?: Record<string, string[]>;
}

export async function saveStudentCourseProgress(
  courseId: number | string,
  payload: CourseProgressPayload
): Promise<CourseProgressResponse> {
  const res = await apiRequest<{ data?: CourseProgressResponse }>(
    `/api/student/courses/${encodeURIComponent(String(courseId))}/progress`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  if (!res?.data) {
    throw new ApiError("Could not save course progress.", 500);
  }
  return res.data;
}

export interface RazorpayOrderData {
  freeEnrolled?: boolean;
  keyId?: string;
  orderId?: string;
  amountPaise?: number;
  currency?: string;
  name?: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
}

export async function createCourseOrder(
  courseId: number | string
): Promise<RazorpayOrderData> {
  const res = await apiRequest<{ data?: RazorpayOrderData }>(
    `/api/student/courses/${encodeURIComponent(String(courseId))}/order`,
    { method: "POST" }
  );
  if (!res?.data) {
    throw new ApiError("Could not initialize course checkout.", 500);
  }
  return res.data;
}

export async function verifyCoursePayment(
  courseId: number | string,
  payload: Record<string, unknown>
): Promise<{ message?: string }> {
  return apiRequest<{ message?: string }>(
    `/api/student/courses/${encodeURIComponent(String(courseId))}/verify`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function loadRazorpayCheckout(): Promise<
  NonNullable<Window["Razorpay"]>
> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay is only available in browser."));
  }
  if (window.Razorpay) return Promise.resolve(window.Razorpay);

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => {
        if (window.Razorpay) resolve(window.Razorpay);
        else reject(new Error("Razorpay failed to load."));
      });
      existing.addEventListener("error", () =>
        reject(new Error("Could not load Razorpay checkout."))
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) resolve(window.Razorpay);
      else reject(new Error("Razorpay failed to initialize."));
    };
    script.onerror = () =>
      reject(new Error("Could not load Razorpay checkout script."));
    document.body.appendChild(script);
  });
}

export interface StudentCertificate {
  id: number;
  certificateId: string;
  studentName: string;
  courseName: string;
  issueDate: string;
  completionDate: string;
  verificationUrl: string;
  status: "valid" | "revoked";
}

export interface StudentCertificates {
  certificates: StudentCertificate[];
  pending: Array<{ enrollmentId: number; courseName: string; completedAt: string }>;
}

export async function fetchStudentCertificates(): Promise<StudentCertificates> {
  const res = await apiRequest<{ data: StudentCertificates }>("/api/student/certificates");
  return res.data;
}

export async function downloadStudentCertificate(certificate: StudentCertificate): Promise<void> {
  const res = await fetch(`${siteConfig.apiUrl}/api/student/certificates/${certificate.id}/pdf`, {
    headers: { Authorization: `Bearer ${getStoredToken() || ""}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.message || "Could not download the certificate.", res.status);
  }
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = `Wellfind-Certificate-${certificate.certificateId}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export interface StudentHeartbeatResponse {
  sessionId: number;
  sessionDate: string;
  startedAt: string;
  lastActiveAt: string;
  durationSeconds: number;
}

export async function sendStudentHeartbeat(params: {
  sessionId?: number | null;
  courseId?: number | string | null;
  enrollmentId?: number | string | null;
  lessonId?: string | null;
  deltaSeconds?: number;
}): Promise<StudentHeartbeatResponse | null> {
  try {
    const res = await apiRequest<{ data: StudentHeartbeatResponse }>(
      "/api/student/activity/heartbeat",
      {
        method: "POST",
        body: JSON.stringify(params),
      }
    );
    return res.data;
  } catch {
    return null;
  }
}
