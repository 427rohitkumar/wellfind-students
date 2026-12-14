"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  CreditCard,
  GraduationCap,
  Headphones,
  Languages,
  Layers,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  PlayCircle,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  User,
  X,
  Award,
} from "lucide-react";
import {
  clearStoredSession,
  createCourseOrder,
  fetchStudentCourses,
  fetchStudentMe,
  getStoredToken,
  loadRazorpayCheckout,
  logoutStudent,
  saveStudentCourseProgress,
  sendStudentHeartbeat,
  verifyCoursePayment,
} from "@/lib/api";
import {
  formatDate,
  formatInr,
  getCompletedLessonIds,
  getLessonCompletedQuestions,
  getLessonSections,
  getPracticeProgress,
  getYoutubeEmbedUrl,
  resolveMediaUrl,
  toggleCompletedLessonId,
  type PracticeProgressMap,
} from "@/lib/lessonUtils";
import type {
  CourseEnrollment,
  CourseLesson,
  SkillCourse,
  StudentUser,
} from "@/lib/types";
import { StudentOverviewTab } from "./StudentOverviewTab";
import { StudentProfileTab } from "./StudentProfileTab";
import { StudentCertificatesTab } from "./StudentCertificatesTab";
import { LessonHtmlBody } from "./LessonHtmlBody";
import { InteractivePlayerFrame } from "./InteractivePlayerFrame";
import { ModuleSearchBar } from "./ModuleSearchBar";
import { CodePlayground } from "./CodePlayground";
import { PracticeQuestionsSection } from "./PracticeQuestionsSection";
import {
  getCodingEnrollments,
  getDefaultLanguageForEnrollments,
  inferLanguageForEnrollment,
  isCodingEnrollment,
  type PlaygroundLanguage,
} from "@/lib/codingAccess";

type DashboardTab = "dashboard" | "learning" | "playground" | "catalog" | "certificates" | "profile";

const TAB_ROUTES: Record<DashboardTab, string> = {
  dashboard: "/dashboard",
  learning: "/dashboard/courses",
  playground: "/dashboard/playground",
  catalog: "/dashboard/catalog",
  certificates: "/dashboard/certificates",
  profile: "/dashboard/profile",
};

interface DashboardWorkspaceProps {
  initialTab?: DashboardTab;
  initialCourseId?: string | null;
}

export function DashboardWorkspace({
  initialTab = "dashboard",
  initialCourseId = null,
}: DashboardWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlLessonId = searchParams.get("lesson");
  const urlSectionParam = searchParams.get("section");
  const [user, setUser] = useState<StudentUser | null>(null);
  const [enrolled, setEnrolled] = useState<CourseEnrollment[]>([]);
  const [catalog, setCatalog] = useState<SkillCourse[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [practiceProgress, setPracticeProgress] = useState<PracticeProgressMap>(
    {}
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const activeTab: DashboardTab = initialTab;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Active course player state
  const [selectedLessonId, setSelectedLessonId] = useState<
    string | number | null
  >(null);
  const [selectedSectionIndex, setSelectedSectionIndex] = useState<
    number | null
  >(null);
  const [sectionFormat, setSectionFormat] = useState<
    "english" | "hinglish" | "summary"
  >("english");
  const [mediumMenuOpen, setMediumMenuOpen] = useState(false);
  const mediumMenuRef = useRef<HTMLDivElement>(null);
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [audioTime, setAudioTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }
      const el = audioRef.current;
      if (!el) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.tagName === "A" ||
          target.isContentEditable ||
          Boolean(target.closest(".cm-editor, [role='textbox'], iframe")))
      ) {
        return;
      }
      e.preventDefault();
      if (el.paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const [collapsedPlaylistIds, setCollapsedPlaylistIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedPlaylistIds, setExpandedPlaylistIds] = useState<
    Record<string, boolean>
  >({});

  // Catalog filters & checkout
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | "IT" | "Non-IT">(
    "ALL"
  );
  const [buyingCourseId, setBuyingCourseId] = useState<string | number | null>(
    null
  );
  const [notice, setNotice] = useState<{
    type: "success" | "error" | "";
    text: string;
  }>({ type: "", text: "" });

  const loadWorkspace = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);

      try {
        const me = await fetchStudentMe();
        setUser(me);
        const localCompleted = getCompletedLessonIds(me.id);
        const localPractice = getPracticeProgress(me.id);
        setPracticeProgress(localPractice);

        const coursesData = await fetchStudentCourses();
        const serverCompleted = new Set<string>(localCompleted);
        for (const e of coursesData.enrolled) {
          for (const lid of e.completedLessonIds || []) {
            serverCompleted.add(String(lid));
          }
        }
        setCompletedIds(Array.from(serverCompleted));
        setEnrolled(coursesData.enrolled);
        setCatalog(coursesData.catalog);

        // One-time background sync of legacy localStorage progress to backend DB
        for (const e of coursesData.enrolled) {
          const courseKey = String(e.courseId || e.id);
          const hasServerSubs =
            e.questionSubmissions && Object.keys(e.questionSubmissions).length > 0;
          const hasServerLessons = (e.completedLessonIds || []).length > 0;
          const localForCourse = localPractice[courseKey] || {};
          const relevantLocalCompleted = localCompleted.filter((lid) =>
            (e.lessons || []).some((l) => String(l.id) === String(lid))
          );
          if (
            !hasServerSubs &&
            !hasServerLessons &&
            (relevantLocalCompleted.length > 0 || Object.keys(localForCourse).length > 0)
          ) {
            void saveStudentCourseProgress(courseKey, {
              action: "sync_legacy",
              completedLessonIds: relevantLocalCompleted,
              practiceProgress: localForCourse,
            })
              .then((res) => {
                setEnrolled((prev) =>
                  prev.map((item) =>
                    String(item.courseId || item.id) === courseKey
                      ? { ...item, ...res }
                      : item
                  )
                );
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        const status =
          err && typeof err === "object" && "status" in err
            ? Number((err as { status?: number }).status)
            : 0;
        if (status === 401 || status === 403) {
          clearStoredSession();
          router.replace("/login");
          return;
        }
        setNotice({
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Could not load your dashboard data.",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    void Promise.resolve().then(() => loadWorkspace(false));
  }, [router, loadWorkspace]);

  useEffect(() => {
    if (!mediumMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        mediumMenuRef.current &&
        !mediumMenuRef.current.contains(event.target as Node)
      ) {
        setMediumMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMediumMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [mediumMenuOpen]);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileMenuOpen]);

  const navigateToTab = useCallback(
    (tab: DashboardTab) => {
      setMobileMenuOpen(false);
      setProfileMenuOpen(false);
      router.push(TAB_ROUTES[tab]);
    },
    [router]
  );

  const handleLogout = async () => {
    await logoutStudent();
    router.replace("/login");
  };

  const handleOpenCourse = (enrollment: CourseEnrollment) => {
    const courseKey = enrollment.courseId || enrollment.id;
    router.push(`/dashboard/courses/${courseKey}`);
  };

  const handleOpenLessonInPlayer = (
    enrollment: CourseEnrollment,
    lesson: CourseLesson
  ) => {
    const courseKey = enrollment.courseId || enrollment.id;
    router.push(`/dashboard/courses/${courseKey}?lesson=${lesson.id}`);
  };

  const handleSelectLesson = (
    enrollment: CourseEnrollment,
    lessonId: string | number,
    secIndex = 0
  ) => {
    const courseKey = enrollment.courseId || enrollment.id;
    setSelectedLessonId(lessonId);
    setSelectedSectionIndex(secIndex);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    const secQuery = secIndex > 0 ? `&section=${secIndex + 1}` : "";
    router.replace(
      `/dashboard/courses/${courseKey}?lesson=${lessonId}${secQuery}`,
      { scroll: false }
    );
  };

  const applyProgressPatch = useCallback(
    (
      courseKey: string | number,
      res: Awaited<ReturnType<typeof saveStudentCourseProgress>>
    ) => {
      const target = String(courseKey);
      setEnrolled((prev) =>
        prev.map((item) =>
          String(item.courseId || item.id) === target ||
          String(item.id) === target
            ? {
                ...item,
                completedLessonIds: res.completedLessonIds,
                questionSubmissions: res.questionSubmissions,
                completionPercent: res.completionPercent,
                completedLessonsCount: res.completedLessonsCount,
                totalLessonsCount: res.totalLessonsCount,
                completedQuestionsCount: res.completedQuestionsCount,
                totalQuestionsCount: res.totalQuestionsCount,
                quizCorrectCount: res.quizCorrectCount,
                quizAttemptedCount: res.quizAttemptedCount,
                lastLessonId: res.lastLessonId,
                lastActivityAt: res.lastActivityAt,
                completedAt: res.completedAt,
              }
            : item
        )
      );
      setCompletedIds((prev) => {
        const next = new Set(prev);
        for (const lid of res.completedLessonIds) next.add(String(lid));
        return Array.from(next);
      });
    },
    []
  );

  const handleToggleComplete = async (lessonId: string | number) => {
    if (!user) return;
    const updated = toggleCompletedLessonId(user.id, lessonId);
    setCompletedIds(updated);
    if (activeEnrollment) {
      const courseKey = activeEnrollment.courseId || activeEnrollment.id;
      try {
        const res = await saveStudentCourseProgress(courseKey, {
          action: "toggle_lesson",
          lessonId,
        });
        applyProgressPatch(courseKey, res);
      } catch {
        // Ignore transient network errors
      }
    }
  };

  const handleSubmitPracticeQuestion = async (
    courseId: string | number,
    lessonId: string | number,
    questionKey: string,
    payload: {
      selectedOption?: string;
      answerText?: string;
      markDone?: boolean;
    }
  ) => {
    if (!user) return;
    const res = await saveStudentCourseProgress(courseId, {
      action: "submit_question",
      lessonId,
      questionKey,
      ...payload,
    });
    applyProgressPatch(courseId, res);
  };

  const handleBuyCourse = async (courseId: string | number) => {
    setBuyingCourseId(courseId);
    setNotice({ type: "", text: "" });

    try {
      const order = await createCourseOrder(courseId);
      if (order.freeEnrolled) {
        setNotice({
          type: "success",
          text: "Course activated! Lessons are now unlocked in My Courses.",
        });
        await loadWorkspace(true);
        router.push(`/dashboard/courses/${courseId}`);
        setBuyingCourseId(null);
        return;
      }

      const Razorpay = await loadRazorpayCheckout();
      await new Promise<void>((resolve) => {
        const rzp = new Razorpay({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amountPaise,
          currency: order.currency,
          name: order.name || "Wellfind Academic",
          description: order.description || "Skill Course Enrollment",
          image: "/icon-logo-wellfind.png",
          prefill: order.prefill,
          theme: { color: "#101D36", backdrop_color: "#35D0BA" },
          modal: { ondismiss: () => resolve() },
          handler: async (result: Record<string, unknown>) => {
            try {
              await verifyCoursePayment(courseId, result);
              setNotice({
                type: "success",
                text: "Payment verified! Your course is now unlocked.",
              });
              await loadWorkspace(true);
              router.push(`/dashboard/courses/${courseId}`);
            } catch (verifyErr) {
              setNotice({
                type: "error",
                text:
                  verifyErr instanceof Error
                    ? verifyErr.message
                    : "Payment verification failed.",
              });
            } finally {
              resolve();
            }
          },
        });
        rzp.open();
      });
    } catch (err) {
      setNotice({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not start course checkout.",
      });
    } finally {
      setBuyingCourseId(null);
    }
  };

  // Learning session activity heartbeat (tracks active time, daily/weekly/monthly hours, peak active time)
  const sessionIdRef = useRef<number | null>(null);
  const lastPingAtRef = useRef<number>(0);

  const trackedEnrollment = initialCourseId
    ? enrolled.find(
        (e) =>
          String(e.courseId) === String(initialCourseId) ||
          String(e.id) === String(initialCourseId)
      ) || null
    : null;
  const trackedCourseId = trackedEnrollment?.courseId ?? null;
  const trackedEnrollmentId = trackedEnrollment?.id ?? null;
  const trackedLessonId = (urlLessonId || selectedLessonId) ? String(urlLessonId || selectedLessonId) : null;

  useEffect(() => {
    if (!user?.id) return;
    lastPingAtRef.current = Date.now();

    const ping = async (deltaSeconds: number) => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden" && deltaSeconds === 0) {
        return;
      }
      const res = await sendStudentHeartbeat({
        sessionId: sessionIdRef.current,
        courseId: trackedCourseId,
        enrollmentId: trackedEnrollmentId,
        lessonId: trackedLessonId,
        deltaSeconds,
      });
      if (res?.sessionId) {
        sessionIdRef.current = res.sessionId;
      }
      lastPingAtRef.current = Date.now();
    };

    void ping(0);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        const elapsed = Math.min(120, Math.max(1, Math.round((Date.now() - lastPingAtRef.current) / 1000)));
        void ping(elapsed);
      } else {
        lastPingAtRef.current = Date.now();
      }
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        const elapsed = Math.min(120, Math.max(0, Math.round((Date.now() - lastPingAtRef.current) / 1000)));
        if (elapsed >= 5) void ping(elapsed);
      } else {
        lastPingAtRef.current = Date.now();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [user?.id, trackedEnrollmentId, trackedCourseId, trackedLessonId]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#EAF0F8] px-4">
        <Loader2 className="h-9 w-9 animate-spin text-[#101D36]" />
        <p className="mt-3 text-sm font-semibold text-[#344054]">
          Loading your Wellfind learning workspace…
        </p>
      </div>
    );
  }

  const studentName =
    user?.name || (user?.email ? user.email.split("@")[0] : "Student");

  const studentInitials =
    studentName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "ST";

  const activeEnrollment = initialCourseId
    ? enrolled.find(
        (e) =>
          String(e.courseId) === String(initialCourseId) ||
          String(e.id) === String(initialCourseId)
      ) || null
    : null;

  const activeLessons = activeEnrollment?.lessons || [];
  const effectiveLessonId = urlLessonId || selectedLessonId;
  const matchedLessonIndex = effectiveLessonId
    ? activeLessons.findIndex(
        (l) => String(l.id) === String(effectiveLessonId)
      )
    : -1;
  const fallbackLessonIndex =
    matchedLessonIndex >= 0
      ? matchedLessonIndex
      : Math.max(
          0,
          activeLessons.findIndex((l) => !completedIds.includes(String(l.id)))
        );
  const activeLessonIndex =
    activeLessons.length > 0 ? fallbackLessonIndex : -1;
  const activeLesson: CourseLesson | null =
    activeLessonIndex >= 0 ? activeLessons[activeLessonIndex] : null;
  const activeSections = getLessonSections(activeLesson);
  const rawSecNum = Number(
    urlSectionParam ||
      (selectedSectionIndex !== null ? selectedSectionIndex + 1 : 1)
  );
  const activeSectionIndex =
    activeSections.length > 0
      ? Math.min(
          Math.max(0, (Number.isFinite(rawSecNum) ? rawSecNum : 1) - 1),
          activeSections.length - 1
        )
      : 0;
  const activeSection = activeSections[activeSectionIndex] || null;
  const contentSections = activeSections.filter((s) => !s.isQuestionsSection);
  const isQuestionsSlide = Boolean(activeSection?.isQuestionsSection);
  const isFirstSection = activeSectionIndex === 0;
  const isLastContentSection =
    !isQuestionsSlide &&
    (contentSections.length <= 1 ||
      activeSectionIndex === contentSections.length - 1);

  const totalLessonsAcrossCourses = enrolled.reduce(
    (sum, e) => sum + (e.lessons?.length || 0),
    0
  );
  const completedCount = enrolled.reduce((sum, e) => {
    const doneInCourse = (e.lessons || []).filter((l) =>
      completedIds.includes(String(l.id))
    ).length;
    return sum + doneInCourse;
  }, 0);
  const activePlansCount = enrolled.filter((e) => !e.isExpired).length;

  const q = searchQuery.trim().toLowerCase();
  const filteredCatalog = catalog.filter((c) => {
    const matchesCat =
      categoryFilter === "ALL" ||
      (c.mainCategory || "IT").toLowerCase() === categoryFilter.toLowerCase();
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q) ||
      (c.toolsCovered || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  const codingEnrollments = getCodingEnrollments(enrolled);
  const hasCodingAccess = codingEnrollments.length > 0;

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    badge?: number;
    icon: typeof LayoutDashboard;
  }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "learning", label: "My Courses", badge: enrolled.length, icon: GraduationCap },
    ...(hasCodingAccess
      ? [{ id: "playground" as const, label: "Code Editor", icon: Code2 }]
      : []),
    { id: "catalog", label: "Explore Catalog", badge: catalog.length, icon: ShoppingBag },
    { id: "certificates", label: "Certificates", icon: Award },
    { id: "profile", label: "My Profile", icon: User },
  ];

  const activeNavLabel =
    navItems.find((n) => n.id === activeTab)?.label || "Dashboard";

  return (
    <div className="wf-print-shell flex h-screen overflow-hidden bg-[#EAF0F8]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="wf-no-print fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`wf-no-print fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-[#1E3154] bg-[#101D36] text-white transition-all duration-200 lg:static lg:h-full lg:translate-x-0 ${
          sidebarCollapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-[#1E3154] px-4 ${
            sidebarCollapsed ? "justify-between lg:justify-center lg:px-2" : "justify-between"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {sidebarCollapsed ? (
              <>
                <Image
                  src="/horizontal-logo.png"
                  alt="Wellfind Academic"
                  width={180}
                  height={42}
                  className="h-9 w-auto object-contain lg:hidden"
                />
                <Image
                  src="/blue-logo-wellfind.png"
                  alt="Wellfind Academic"
                  width={36}
                  height={36}
                  className="hidden h-9 w-9 object-contain lg:block"
                />
              </>
            ) : (
              <Image
                src="/horizontal-logo.png"
                alt="Wellfind Academic"
                width={180}
                height={42}
                className="h-9 w-auto object-contain"
              />
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-[#1B2B47] lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Menu Items */}
        <div
          className={`px-4 pt-5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400/80 ${
            sidebarCollapsed ? "lg:hidden" : ""
          }`}
        >
          Learning Portal
        </div>
        <nav
          className={`flex-1 space-y-1 overflow-y-auto px-3 ${
            sidebarCollapsed ? "lg:pt-4" : ""
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={sidebarCollapsed ? item.label : undefined}
                aria-label={item.label}
                onClick={() => navigateToTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
                } ${
                  isActive
                    ? "bg-[#35D0BA] text-[#101D36] shadow-sm font-bold"
                    : "text-slate-300 hover:bg-[#1B2B47] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={sidebarCollapsed ? "lg:hidden" : ""}>
                    {item.label}
                  </span>
                </span>
                {typeof item.badge === "number" && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      sidebarCollapsed ? "lg:hidden" : ""
                    } ${
                      isActive
                        ? "bg-[#101D36] text-[#35D0BA]"
                        : "bg-[#1B2B47] text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Logout */}
        <div className="border-t border-[#1E3154] p-3">
          <button
            type="button"
            title={sidebarCollapsed ? "Logout" : undefined}
            aria-label="Logout"
            onClick={handleLogout}
            className={`flex w-full items-center gap-2.5 rounded-xl border border-[#1E3154] bg-[#1B2B47] px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#24385B] ${
              sidebarCollapsed ? "lg:justify-center lg:px-0" : ""
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0 text-[#35D0BA]" />
            <span className={sidebarCollapsed ? "lg:hidden" : ""}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Right Main Area */}
      <div className="wf-print-shell flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="wf-no-print z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:pl-3 lg:pr-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-[#101D36] hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden rounded-xl border border-slate-200 bg-slate-50 p-2 text-[#101D36] transition hover:bg-slate-100 lg:inline-flex"
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={sidebarCollapsed ? "Expand menu" : "Collapse menu"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <div>
              <h2 className="text-sm font-extrabold text-[#101D36] sm:text-base">
                {activeNavLabel}
              </h2>
              <p className="hidden text-[11px] text-[#53647D] sm:block">
                Wellfind Academic Student Learning Portal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadWorkspace(true)}
              disabled={refreshing}
              title="Refresh courses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-[#101D36] transition hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Profile Circle Icon & Dropdown */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Open student profile menu"
                title={studentName}
                className="group relative flex h-9 w-9 items-center justify-center rounded-full bg-[#101D36] text-xs font-extrabold text-[#35D0BA] ring-2 ring-[#35D0BA]/40 shadow-sm transition hover:ring-[#35D0BA] focus:outline-none focus:ring-2 focus:ring-[#35D0BA]"
              >
                {user?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaUrl(user.avatar)}
                    alt={studentName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  studentInitials
                )}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-72 origin-top-right overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5"
                >
                  {/* Profile Identity Header */}
                  <div className="border-b border-slate-100 bg-gradient-to-br from-[#101D36] to-[#17294B] p-4 text-white">
                    <div className="flex items-center gap-3">
                      {user?.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveMediaUrl(user.avatar)}
                          alt={studentName}
                          className="h-11 w-11 shrink-0 rounded-xl border border-white/20 object-cover shadow-sm"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#35D0BA] text-sm font-extrabold text-[#101D36] shadow-sm">
                          {studentInitials}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-extrabold text-white">
                          {studentName}
                        </div>
                        <div className="truncate text-xs text-slate-300">
                          {user?.email || user?.phone || "Student Account"}
                        </div>
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#35D0BA]/15 px-2 py-0.5 text-[10px] font-bold text-[#35D0BA]">
                          <ShieldCheck className="h-3 w-3" />
                          {user?.status === "active"
                            ? "Active Student"
                            : user?.status || "Active"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Links */}
                  <div className="p-2">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("profile")}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#101D36] transition hover:bg-slate-100"
                    >
                      <span className="flex items-center gap-2.5">
                        <Settings className="h-4 w-4 text-[#0F6F63]" />
                        My Profile &amp; Account
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("learning")}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#101D36] transition hover:bg-slate-100"
                    >
                      <span className="flex items-center gap-2.5">
                        <GraduationCap className="h-4 w-4 text-indigo-600" />
                        My Courses
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#53647D]">
                        {enrolled.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("catalog")}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#101D36] transition hover:bg-slate-100"
                    >
                      <span className="flex items-center gap-2.5">
                        <ShoppingBag className="h-4 w-4 text-emerald-600" />
                        Explore Catalog
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-[#53647D]">
                        {catalog.length}
                      </span>
                    </button>
                  </div>

                  {/* Sign Out */}
                  <div className="border-t border-slate-100 p-2">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        void handleLogout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <div
          ref={scrollContainerRef}
          className={`wf-print-scroll flex-1 ${
            activeTab === "playground" && hasCodingAccess
              ? "overflow-hidden"
              : "overflow-y-auto"
          }`}
        >
          <main
            className={
              activeTab === "playground" && hasCodingAccess
                ? "h-full w-full max-w-none p-0"
                : `mx-auto w-full px-4 py-5 sm:px-6 lg:px-8 print:max-w-none print:p-0 ${
                    activeTab === "learning" && activeEnrollment
                      ? "max-w-[1520px]"
                      : "max-w-7xl"
                  }`
            }
          >
        {/* Global Notice */}
        {notice.text && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice({ type: "", text: "" })}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 0: DASHBOARD OVERVIEW */}
        {activeTab === "dashboard" && (
          <StudentOverviewTab
            studentName={studentName}
            enrolled={enrolled}
            catalogCount={catalog.length}
            completedIds={completedIds}
            totalLessonsAcrossCourses={totalLessonsAcrossCourses}
            completedCount={completedCount}
            activePlansCount={activePlansCount}
            onOpenCourse={handleOpenCourse}
            onSwitchTab={navigateToTab}
          />
        )}

        {/* TAB 1: MY LEARNING */}
        {activeTab === "learning" && !activeEnrollment && (
          <>
            {/* Welcome & KPIs */}
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-extrabold text-[#101D36]">
                  Welcome back, {studentName}
                </h1>
                <p className="mt-1 text-sm text-[#53647D]">
                  Continue your serious learning modules or explore new courses.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToTab("catalog")}
                className="inline-flex items-center gap-2 self-start rounded-xl bg-[#101D36] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E3154]"
              >
                <ShoppingBag className="h-4 w-4 text-[#35D0BA]" />
                Browse All Courses
              </button>
            </div>

            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0F8] text-[#101D36]">
                    <BookOpen className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#53647D]">
                      Enrolled Courses
                    </p>
                    <p className="text-xl font-extrabold text-[#101D36]">
                      {enrolled.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D7F6F1] text-[#0F6F63]">
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#53647D]">
                      Active Plans
                    </p>
                    <p className="text-xl font-extrabold text-[#101D36]">
                      {activePlansCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF0F8] text-[#101D36]">
                    <Layers className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#53647D]">
                      Lessons Unlocked
                    </p>
                    <p className="text-xl font-extrabold text-[#101D36]">
                      {totalLessonsAcrossCourses}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D7F6F1] text-[#0F6F63]">
                    <TrendingUp className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[#53647D]">
                      Lessons Completed
                    </p>
                    <p className="text-xl font-extrabold text-[#101D36]">
                      {completedCount} / {totalLessonsAcrossCourses}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Enrolled Course List */}
            {enrolled.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D7F6F1] text-[#0F6F63]">
                  <BookOpen className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-xl font-bold text-[#101D36]">
                  No Enrolled Courses Yet
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-[#53647D]">
                  Explore our structured online courses in the catalog to start
                  learning and tracking your progress.
                </p>
                <button
                  type="button"
                  onClick={() => navigateToTab("catalog")}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#101D36] px-5 py-3 text-sm font-bold text-white hover:bg-[#1E3154]"
                >
                  Explore Course Catalog
                  <ArrowRight className="h-4 w-4 text-[#35D0BA]" />
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {enrolled.map((item) => {
                  const course = item.course;
                  const title =
                    course?.title || item.courseTitle || "Enrolled Course";
                  const total = item.lessons.length;
                  const done = item.lessons.filter((l) =>
                    (item.completedLessonIds || completedIds).includes(String(l.id))
                  ).length;
                  const fallbackPct = total > 0 ? Math.round((done / total) * 100) : 0;
                  const pct =
                    typeof item.completionPercent === "number"
                      ? item.completionPercent
                      : fallbackPct;

                  const thumb =
                    course?.thumbnail ||
                    course?.thumbnailUrl ||
                    item.studyCourse?.thumbnail ||
                    null;

                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                    >
                      <div>
                        {thumb ? (
                          <Image
                            src={resolveMediaUrl(thumb)}
                            alt={title}
                            width={640}
                            height={360}
                            className="h-44 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-36 items-center justify-center bg-[#101D36] text-[#35D0BA]">
                            <BookOpen className="h-10 w-10" />
                          </div>
                        )}

                        <div className="p-5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#EAF0F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#101D36]">
                              {course?.category || "Skill Course"}
                            </span>
                            {item.isExpired && item.lessons.length > 0 ? (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                                Classes Ended · Notes Active
                              </span>
                            ) : item.isExpired ? (
                              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                                Expired
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#D7F6F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6F63]">
                                Active
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 text-base font-bold text-[#101D36] line-clamp-2">
                            {title}
                          </h3>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#53647D]">
                            <span className="inline-flex items-center gap-1">
                              <Layers className="h-3.5 w-3.5" />
                              {total} lessons
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {item.expiresAt
                                ? `Valid till ${formatDate(item.expiresAt)}`
                                : "Lifetime Access"}
                            </span>
                          </div>

                          {/* Progress bar */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#53647D]">
                                Progress
                              </span>
                              <span className="font-bold text-[#101D36]">
                                {done}/{total} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#35D0BA] transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-100 p-4">
                        {item.isExpired && item.lessons.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => handleBuyCourse(item.courseId)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-amber-600"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            Renew Course Access
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenCourse(item)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#101D36] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E3154]"
                          >
                            <PlayCircle className="h-4 w-4 text-[#35D0BA]" />
                            {item.isExpired
                              ? "Open Notes & Recorded Content"
                              : done > 0
                                ? "Continue Learning"
                                : "Start Course"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 1C: COURSE NOT FOUND FOR INVALID URL */}
        {activeTab === "learning" && initialCourseId && !activeEnrollment && (
          <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#101D36]">
              <BookOpen className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#101D36]">
              Course Not Found
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#53647D]">
              This course is either not in your enrollments or the link is no longer valid.
            </p>
            <button
              type="button"
              onClick={() => navigateToTab("learning")}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#101D36] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E3154]"
            >
              <ArrowLeft className="h-4 w-4 text-[#35D0BA]" />
              Back to My Courses
            </button>
          </div>
        )}

        {/* TAB 1B: COURSE PLAYER / LESSON WORKSPACE (Left: Content/Article, Right: Playlist) */}
        {activeTab === "learning" && activeEnrollment && (
          <div>
            {/* Top Breadcrumb, Module Search & Validity Bar */}
            <div className="wf-no-print mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => navigateToTab("learning")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-semibold text-[#101D36] shadow-xs transition hover:bg-slate-50"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  My Courses
                </button>
                <span className="text-slate-400">/</span>
                <span className="truncate font-bold text-[#101D36]">
                  {activeEnrollment.course?.title || activeEnrollment.courseTitle}
                </span>
              </div>

              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <ModuleSearchBar
                  enrolled={[activeEnrollment]}
                  completedIds={completedIds}
                  onSelectLesson={handleOpenLessonInPlayer}
                  className="relative w-full sm:w-72 lg:w-80"
                />
                {isCodingEnrollment(activeEnrollment) && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/dashboard/playground?lang=${inferLanguageForEnrollment(activeEnrollment)}`
                      )
                    }
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#101D36] px-3.5 py-2 text-xs font-bold text-[#35D0BA] shadow-xs transition hover:bg-[#1E3154]"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Code Editor
                  </button>
                )}
                <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#101D36] sm:self-auto">
                  <Calendar className="h-3.5 w-3.5 text-[#0F6F63]" />
                  {activeEnrollment.expiresAt
                    ? `Valid till ${formatDate(activeEnrollment.expiresAt)}`
                    : "Lifetime Access"}
                </span>
              </div>
            </div>

            <div className="wf-print-grid grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_410px]">
              {/* LEFT: Main Video Player & Editorial Article Reader */}
              <div className="min-w-0">
                {!activeLesson ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-[#53647D] shadow-sm">
                    Select a module from the playlist on the right to start reading.
                  </div>
                ) : (
                  <article className="wf-print-article rounded-2xl border border-slate-200/90 bg-white px-6 py-7 shadow-sm sm:px-9 sm:py-8">
                    <div className="mx-auto max-w-[820px] print:max-w-none">
                      {/* Print-only brand & course header */}
                      <div className="wf-print-only mb-4 hidden items-center justify-between border-b border-slate-300 pb-2 text-xs font-semibold text-slate-600">
                        <span>Wellfind Academic · Student Learning Portal</span>
                        <span>
                          {activeEnrollment.course?.title ||
                            activeEnrollment.courseTitle}
                        </span>
                      </div>

                      {/* Editorial Article Header */}
                      <header className="border-b border-slate-200/80 pb-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-[#D7F6F1] px-3 py-1 text-xs font-bold text-[#0F6F63]">
                              {activeLesson.chapterNumber != null
                                ? `Module ${activeLesson.chapterNumber}`
                                : "Module"}
                              {activeLesson.chapterTitle
                                ? ` · ${activeLesson.chapterTitle}`
                                : ""}
                            </span>
                            {activeLesson.readingMinutes && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#53647D]">
                                <Clock className="h-3.5 w-3.5" />
                                {activeLesson.readingMinutes} min read
                              </span>
                            )}
                          </div>

                          <div className="wf-no-print flex flex-wrap items-center gap-2">
                            {!isQuestionsSlide && activeSection && (() => {
                              const mediumItems: Array<{
                                key: "english" | "hinglish" | "summary";
                                label: string;
                                html: string;
                              }> = [
                                { key: "english", label: "English", html: activeSection.body || "" },
                                { key: "hinglish", label: "Hinglish", html: activeSection.hinglishBody || "" },
                                { key: "summary", label: "Quick Summary", html: activeSection.summaryBody || "" },
                              ];
                              const currentMedium =
                                mediumItems.find((m) => m.key === sectionFormat) ||
                                mediumItems[0];
                              return (
                                <div ref={mediumMenuRef} className="relative">
                                  <button
                                    type="button"
                                    aria-haspopup="menu"
                                    aria-expanded={mediumMenuOpen}
                                    title="Switch reading medium"
                                    onClick={() => setMediumMenuOpen((o) => !o)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#101D36] shadow-2xs transition hover:bg-slate-50"
                                  >
                                    <Languages className="h-4 w-4 text-[#0F6F63]" />
                                    <span>{currentMedium.label}</span>
                                    <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                                  </button>
                                  {mediumMenuOpen && (
                                    <div
                                      role="menu"
                                      aria-label="Reading medium"
                                      className="absolute right-0 top-full z-30 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                                    >
                                      {mediumItems.map((m) => {
                                        const isSelected = sectionFormat === m.key;
                                        const isFilled =
                                          m.html
                                            .replace(/<[^>]*>/g, "")
                                            .replace(/&nbsp;/gi, " ")
                                            .trim().length > 0;
                                        return (
                                          <button
                                            key={m.key}
                                            type="button"
                                            role="menuitemradio"
                                            aria-checked={isSelected}
                                            onClick={() => {
                                              setSectionFormat(m.key);
                                              setMediumMenuOpen(false);
                                            }}
                                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                                              isSelected
                                                ? "bg-slate-100 font-bold text-[#101D36]"
                                                : "font-medium text-slate-700 hover:bg-slate-50"
                                            }`}
                                          >
                                            <span className="inline-flex items-center gap-2">
                                              <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                  isFilled ? "bg-[#10B981]" : "bg-slate-300"
                                                }`}
                                              />
                                              {m.label}
                                            </span>
                                            {isSelected && (
                                              <Check className="h-3.5 w-3.5 text-[#101D36]" />
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => window.print()}
                              title="Print this module or Save as PDF"
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#101D36] shadow-2xs transition hover:bg-slate-50"
                            >
                              <Printer className="h-4 w-4 text-[#0F6F63]" />
                              <span>Print / PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleComplete(activeLesson.id)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                                completedIds.includes(String(activeLesson.id))
                                  ? "bg-[#35D0BA] text-[#101D36] shadow-xs"
                                  : "border border-slate-200 bg-slate-50 text-[#344054] hover:bg-[#EAF0F8]"
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              {completedIds.includes(String(activeLesson.id))
                                ? "Completed"
                                : "Mark Complete"}
                            </button>

                            {sectionFormat === "english" &&
                              !isQuestionsSlide &&
                              Boolean(activeSection?.audioUrl) && (() => {
                                const audioKey = `${activeLesson.id}-${activeSection?.id || activeSectionIndex}`;
                                const isPlayingNow = activeAudioKey === audioKey;
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const el = audioRef.current;
                                      if (!el) return;
                                      if (isPlayingNow && !el.paused) {
                                        el.pause();
                                        setActiveAudioKey(null);
                                      } else {
                                        setActiveAudioKey(audioKey);
                                        el.play().catch(() => {});
                                      }
                                    }}
                                    title={
                                      isPlayingNow
                                        ? "Pause English audio"
                                        : "Listen to English audio"
                                    }
                                    aria-label={
                                      isPlayingNow
                                        ? "Pause English audio"
                                        : "Listen to English audio"
                                    }
                                    aria-pressed={isPlayingNow}
                                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                                      isPlayingNow
                                        ? "border-[#101D36] bg-[#101D36] text-[#35D0BA] shadow-xs"
                                        : "border-slate-200 bg-white text-[#101D36] shadow-2xs hover:bg-slate-50"
                                    }`}
                                  >
                                    {isPlayingNow ? (
                                      <Pause className="h-4 w-4" />
                                    ) : (
                                      <Headphones className="h-4 w-4" />
                                    )}
                                  </button>
                                );
                              })()}
                          </div>
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#101D36] sm:text-3xl">
                          {activeLesson.title}
                        </h1>

                        {activeLesson.summary &&
                          !(activeLesson.body || "")
                            .toLowerCase()
                            .includes(
                              activeLesson.summary.trim().slice(0, 32).toLowerCase()
                            ) && (
                            <p className="mt-3 text-base leading-relaxed text-[#53647D]">
                              {activeLesson.summary}
                            </p>
                          )}
                      </header>

                      {/* Interactive .player.js Video Player (shown at top of Section 1) */}
                      {isFirstSection &&
                        (activeLesson.playerUrl ||
                          activeSection?.playerUrl ||
                          activeLesson.sections?.[0]?.playerUrl) && (
                          <InteractivePlayerFrame
                            playerUrl={
                              (activeLesson.playerUrl ||
                                activeSection?.playerUrl ||
                                activeLesson.sections?.[0]?.playerUrl) as string
                            }
                            title={activeLesson.title}
                          />
                        )}

                      {/* Video Player (shown on Section 1) */}
                      {isFirstSection &&
                        getYoutubeEmbedUrl(activeLesson.youtubeUrl) && (
                          <div className="wf-no-print mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-md aspect-video">
                            <iframe
                              src={getYoutubeEmbedUrl(activeLesson.youtubeUrl)}
                              title={activeLesson.title}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                            />
                          </div>
                        )}

                      {/* Optional Intro (shown on Section 1, only if distinct from summary and body) */}
                      {isFirstSection &&
                        activeLesson.intro &&
                        activeLesson.intro.trim() !==
                          (activeLesson.summary || "").trim() &&
                        !(activeLesson.body || "")
                          .toLowerCase()
                          .includes(
                            activeLesson.intro.trim().slice(0, 32).toLowerCase()
                          ) && (
                          <p className="mt-6 text-base leading-relaxed text-[#344054]">
                            {activeLesson.intro}
                          </p>
                        )}

                      {isFirstSection &&
                        Array.isArray(activeLesson.learnPoints) &&
                        activeLesson.learnPoints.length > 0 && (
                          <div className="mt-6 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-5">
                            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                              What You Will Learn
                            </div>
                            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#1E293B]">
                              {activeLesson.learnPoints.map((pt, idx) => (
                                <li key={idx}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* Active Slide Content (On Screen) */}
                      {activeSection && !isQuestionsSlide && (() => {
                        const formatOptions: Array<{
                          key: "english" | "hinglish" | "summary";
                          label: string;
                          html: string;
                        }> = [
                          { key: "english", label: "English", html: activeSection.body || "" },
                          { key: "hinglish", label: "Hinglish", html: activeSection.hinglishBody || "" },
                          { key: "summary", label: "Quick Summary", html: activeSection.summaryBody || "" },
                        ];
                        const chosenFmt =
                          formatOptions.find((f) => f.key === sectionFormat) ||
                          formatOptions[0];
                        const hasChosenContent =
                          chosenFmt.html
                            .replace(/<[^>]*>/g, "")
                            .replace(/&nbsp;/gi, " ")
                            .trim().length > 0;
                        const audioKey = `${activeLesson.id}-${activeSection.id || activeSectionIndex}`;
                        const isAudioOpen =
                          sectionFormat === "english" &&
                          activeAudioKey === audioKey &&
                          Boolean(activeSection.audioUrl);
                        const activeCues =
                          sectionFormat === "english" &&
                          Array.isArray(activeSection.audioSync)
                            ? activeSection.audioSync
                            : [];
                        const activeCue = isAudioOpen
                          ? activeCues.find(
                              (c) => audioTime >= c.start && audioTime <= c.end
                            ) || null
                          : null;

                        return (
                          <div className={activeSections.length > 1 ? "wf-no-print" : ""}>
                            {activeSections.length > 1 && (
                              <h2 className="mt-7 text-xl font-extrabold tracking-tight text-[#101D36] sm:text-2xl">
                                {activeSection.title}
                              </h2>
                            )}

                            {sectionFormat === "english" && activeSection.audioUrl && (
                              <audio
                                key={audioKey}
                                ref={audioRef}
                                preload="metadata"
                                src={resolveMediaUrl(activeSection.audioUrl)}
                                onTimeUpdate={(e) =>
                                  setAudioTime(e.currentTarget.currentTime)
                                }
                                onPlay={() => setActiveAudioKey(audioKey)}
                                onPause={() => setActiveAudioKey(null)}
                                onEnded={() => {
                                  setActiveAudioKey(null);
                                  setAudioTime(0);
                                }}
                                className="hidden"
                              />
                            )}

                            {hasChosenContent ? (
                              <LessonHtmlBody
                                html={chosenFmt.html}
                                activeCueText={activeCue?.text || null}
                                audioSync={activeCues}
                                onCueJump={(startTime) => {
                                  const el = audioRef.current;
                                  if (!el) return;
                                  el.currentTime = startTime;
                                  setAudioTime(startTime);
                                  setActiveAudioKey(audioKey);
                                  el.play().catch(() => {});
                                }}
                                className="wf-lesson-prose mt-4"
                              />
                            ) : (
                              <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
                                {chosenFmt.label} format is not added for this section yet.
                                {sectionFormat !== "english" && (
                                  <button
                                    type="button"
                                    onClick={() => setSectionFormat("english")}
                                    className="ml-2 font-semibold text-[#101D36] underline"
                                  >
                                    Switch to English
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* Full Module Content (Print / PDF exports all content sections together) */}
                      {activeSections.length > 1 && (
                        <div className="hidden wf-print-block">
                          {contentSections.map((sec, si) => (
                            <div key={sec.id || si} className="mt-6">
                              <h2 className="text-xl font-extrabold text-[#101D36]">
                                {si + 1}. {sec.title}
                              </h2>
                              <LessonHtmlBody
                                html={sec.body}
                                className="wf-lesson-prose mt-3"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {isLastContentSection &&
                        Array.isArray(activeLesson.keyPoints) &&
                        activeLesson.keyPoints.length > 0 && (
                          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
                            <div className="text-xs font-extrabold uppercase tracking-wider text-[#101D36]">
                              Key Takeaways
                            </div>
                            <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-[#334155]">
                              {activeLesson.keyPoints.map((pt, idx) => (
                                <li key={idx}>{pt}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* Practice Questions (dedicated final section slide, and always included in print) */}
                      {(isQuestionsSlide || contentSections.length === 0) &&
                        Array.isArray(activeLesson.practiceQuestions) &&
                        activeLesson.practiceQuestions.length > 0 &&
                        (() => {
                          const courseKey =
                            activeEnrollment.courseId || activeEnrollment.id;
                          const lessonSubmissions =
                            activeEnrollment.questionSubmissions?.[
                              String(activeLesson.id)
                            ] || {};
                          const legacyDoneKeys = getLessonCompletedQuestions(
                            practiceProgress,
                            courseKey,
                            activeLesson.id
                          );
                          return (
                            <PracticeQuestionsSection
                              lessonId={activeLesson.id}
                              questions={activeLesson.practiceQuestions}
                              submissions={lessonSubmissions}
                              legacyDoneKeys={legacyDoneKeys}
                              onSubmitQuestion={(qKey, payload) =>
                                handleSubmitPracticeQuestion(
                                  courseKey,
                                  activeLesson.id,
                                  qKey,
                                  payload
                                )
                              }
                            />
                          );
                        })()}

                      {/* Prev / Next Slide & Module Navigation */}
                      <footer className="wf-no-print mt-10 grid gap-3 border-t border-slate-200 pt-6 sm:grid-cols-2">
                        <button
                          type="button"
                          disabled={
                            activeSectionIndex <= 0 && activeLessonIndex <= 0
                          }
                          onClick={() => {
                            if (activeSectionIndex > 0) {
                              handleSelectLesson(
                                activeEnrollment,
                                activeLesson.id,
                                activeSectionIndex - 1
                              );
                            } else if (activeLessonIndex > 0) {
                              handleSelectLesson(
                                activeEnrollment,
                                activeLessons[activeLessonIndex - 1].id,
                                0
                              );
                            }
                          }}
                          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-slate-300 hover:bg-white disabled:pointer-events-none disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4 shrink-0 text-[#53647D]" />
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#53647D]">
                              {activeSectionIndex > 0
                                ? "Previous Section"
                                : "Previous Module"}
                            </div>
                            <div className="truncate text-xs font-bold text-[#101D36]">
                              {activeSectionIndex > 0
                                ? activeSections[activeSectionIndex - 1]?.title
                                : activeLessonIndex > 0
                                  ? activeLessons[activeLessonIndex - 1].title
                                  : "Start of course"}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          disabled={
                            activeSectionIndex >= activeSections.length - 1 &&
                            (activeLessonIndex < 0 ||
                              activeLessonIndex >= activeLessons.length - 1)
                          }
                          onClick={() => {
                            if (
                              activeSectionIndex <
                              activeSections.length - 1
                            ) {
                              handleSelectLesson(
                                activeEnrollment,
                                activeLesson.id,
                                activeSectionIndex + 1
                              );
                            } else if (
                              activeLessonIndex <
                              activeLessons.length - 1
                            ) {
                              handleSelectLesson(
                                activeEnrollment,
                                activeLessons[activeLessonIndex + 1].id,
                                0
                              );
                            }
                          }}
                          className="flex items-center justify-between gap-3 rounded-xl bg-[#101D36] p-3.5 text-left text-white transition hover:bg-[#1E3154] disabled:pointer-events-none disabled:opacity-40"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#35D0BA]">
                              {activeSectionIndex < activeSections.length - 1
                                ? `Next Section (${activeSectionIndex + 2}/${activeSections.length})`
                                : "Next Module"}
                            </div>
                            <div className="truncate text-xs font-bold text-white">
                              {activeSectionIndex < activeSections.length - 1
                                ? activeSections[activeSectionIndex + 1]?.title
                                : activeLessonIndex >= 0 &&
                                    activeLessonIndex <
                                      activeLessons.length - 1
                                  ? activeLessons[activeLessonIndex + 1].title
                                  : "End of course"}
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#35D0BA]" />
                        </button>
                      </footer>
                    </div>
                  </article>
                )}
              </div>

              {/* RIGHT: Course Modules Playlist (YouTube-style right sidebar) */}
              <aside className="wf-no-print min-w-0">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-6">
                  <div className="bg-gradient-to-br from-[#101D36] to-[#17294B] p-4 text-white">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#35D0BA]">
                        Course Playlist
                      </span>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
                        {activeLessons.length} modules
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-sm font-extrabold leading-snug text-white">
                      {activeEnrollment.course?.title ||
                        activeEnrollment.courseTitle}
                    </h2>
                    {(() => {
                      const doneInCourse = activeLessons.filter((l) =>
                        completedIds.includes(String(l.id))
                      ).length;
                      const pct =
                        activeLessons.length > 0
                          ? Math.round((doneInCourse / activeLessons.length) * 100)
                          : 0;
                      return (
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] font-medium text-slate-300">
                            <span>
                              {doneInCourse} of {activeLessons.length} completed
                            </span>
                            <span className="font-bold text-[#35D0BA]">{pct}%</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                            <div
                              className="h-full rounded-full bg-[#35D0BA] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="wf-thin-scroll max-h-[calc(100vh-15rem)] divide-y divide-slate-100 overflow-y-auto">
                    {activeLessons.length === 0 ? (
                      <p className="p-4 text-xs text-[#53647D]">
                        No published modules are linked to this course yet.
                      </p>
                    ) : (
                      activeLessons.map((lesson, idx) => {
                        const lessonKey = String(lesson.id);
                        const isSelected =
                          activeLesson && lessonKey === String(activeLesson.id);
                        const isDone = completedIds.includes(lessonKey);
                        const lessonSections = getLessonSections(lesson);
                        const hasSections = lessonSections.length > 1;
                        const isDropdownOpen = isSelected
                          ? !collapsedPlaylistIds[lessonKey]
                          : Boolean(expandedPlaylistIds[lessonKey]);

                        const toggleDropdown = () => {
                          if (isSelected) {
                            setCollapsedPlaylistIds((prev) => ({
                              ...prev,
                              [lessonKey]: !prev[lessonKey],
                            }));
                          } else {
                            setExpandedPlaylistIds((prev) => ({
                              ...prev,
                              [lessonKey]: !prev[lessonKey],
                            }));
                          }
                        };

                        return (
                          <div key={lesson.id}>
                            <div
                              className={`group flex w-full items-start gap-2.5 border-l-[3px] px-3.5 py-3 transition-colors ${
                                isSelected && !hasSections
                                  ? "border-l-[#35D0BA] bg-[#F0FDFA]"
                                  : isDropdownOpen
                                    ? "border-l-slate-300 bg-slate-100/80"
                                    : "border-l-transparent bg-white hover:bg-slate-50"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSelected && hasSections) {
                                    toggleDropdown();
                                  } else {
                                    setCollapsedPlaylistIds((prev) => ({
                                      ...prev,
                                      [lessonKey]: false,
                                    }));
                                    handleSelectLesson(
                                      activeEnrollment,
                                      lesson.id,
                                      0
                                    );
                                  }
                                }}
                                className="flex min-w-0 flex-1 items-start gap-3 text-left"
                              >
                                <span
                                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                                    isDone
                                      ? "bg-[#35D0BA] text-[#101D36]"
                                      : isSelected
                                        ? "bg-[#101D36] text-[#35D0BA]"
                                        : "border border-slate-200 bg-slate-50 text-[#53647D] group-hover:border-slate-300 group-hover:bg-white"
                                  }`}
                                >
                                  {isDone ? "✓" : idx + 1}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p
                                    className={`text-[13px] leading-snug ${
                                      isSelected
                                        ? "font-bold text-[#101D36]"
                                        : "font-medium text-[#344054] group-hover:text-[#101D36]"
                                    }`}
                                  >
                                    {lesson.title}
                                  </p>
                                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[#53647D]">
                                    {lesson.readingMinutes && (
                                      <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3 text-slate-400" />
                                        {lesson.readingMinutes} min
                                      </span>
                                    )}
                                    {hasSections && (
                                      <span className="text-[11px] font-medium text-[#0F6F63]">
                                        • {lessonSections.length} sections
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>

                              {hasSections && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleDropdown();
                                  }}
                                  aria-expanded={isDropdownOpen}
                                  aria-label={
                                    isDropdownOpen
                                      ? `Collapse sections for ${lesson.title}`
                                      : `Expand sections for ${lesson.title}`
                                  }
                                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#53647D] transition hover:bg-slate-200/70 hover:text-[#101D36]"
                                >
                                  <ChevronDown
                                    className={`h-4 w-4 transition-transform duration-150 ${
                                      isDropdownOpen ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>
                              )}
                            </div>

                            {hasSections && isDropdownOpen && (
                              <div className="border-y border-slate-200/80 bg-slate-100/90 px-3.5 py-2 pl-11 space-y-1">
                                {lessonSections.map((sec, si) => {
                                  const isSecSelected =
                                    isSelected && si === activeSectionIndex;
                                  return (
                                    <button
                                      key={sec.id || si}
                                      type="button"
                                      onClick={() => {
                                        setCollapsedPlaylistIds((prev) => ({
                                          ...prev,
                                          [lessonKey]: false,
                                        }));
                                        handleSelectLesson(
                                          activeEnrollment,
                                          lesson.id,
                                          si
                                        );
                                      }}
                                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                                        isSecSelected
                                          ? "bg-[#101D36] font-bold text-white"
                                          : "text-[#475569] hover:bg-slate-200/60 hover:text-[#101D36]"
                                      }`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                          isSecSelected
                                            ? "bg-[#35D0BA]"
                                            : "bg-slate-400"
                                        }`}
                                      />
                                      <span className="truncate">
                                        {si + 1}. {sec.title}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}

        {/* TAB 3: EXPLORE CATALOG */}
        {activeTab === "catalog" && (
          <div>
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-extrabold text-[#101D36]">
                  Explore Online Courses
                </h1>
                <p className="mt-1 text-sm text-[#53647D]">
                  Enroll in structured skill courses and unlock lessons
                  immediately on your dashboard.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["ALL", "IT", "Non-IT"] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                      categoryFilter === cat
                        ? "bg-[#101D36] text-white"
                        : "bg-white text-[#344054] border border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {cat === "ALL" ? "All Tracks" : cat}
                  </button>
                ))}
                <div className="relative w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search courses..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-[#101D36] focus:border-[#35D0BA] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {filteredCatalog.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-[#53647D]">
                No published courses match your current search or filter.
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCatalog.map((course) => {
                  const salePrice = Number(course.salePrice ?? 0);
                  const regPrice = Number(course.regularPrice ?? 0);
                  const effective =
                    salePrice > 0 ? salePrice : regPrice > 0 ? regPrice : 0;
                  const isBuying = String(buyingCourseId) === String(course.id);

                  const catalogThumb = course.thumbnail || course.thumbnailUrl || null;

                  return (
                    <article
                      key={course.id}
                      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      <div>
                        {catalogThumb ? (
                          <Image
                            src={resolveMediaUrl(catalogThumb)}
                            alt={course.title}
                            width={640}
                            height={360}
                            className="h-44 w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-36 items-center justify-center bg-[#101D36] text-[#35D0BA]">
                            <BookOpen className="h-10 w-10" />
                          </div>
                        )}

                        <div className="p-5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-[#EAF0F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#101D36]">
                              {course.category || "Skill Course"}
                            </span>
                            {course.skillLevel && (
                              <span className="text-[11px] font-medium text-[#53647D]">
                                {course.skillLevel}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-3 text-base font-bold text-[#101D36]">
                            {course.title}
                          </h3>
                          {course.description && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#53647D] line-clamp-3">
                              {course.description}
                            </p>
                          )}

                          <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#344054]">
                            {course.durationLabel && (
                              <span className="rounded-md bg-slate-50 px-2 py-1 border border-slate-200">
                                {course.durationLabel}
                              </span>
                            )}
                            {typeof course.lessonCount === "number" && (
                              <span className="rounded-md bg-slate-50 px-2 py-1 border border-slate-200">
                                {course.lessonCount} lessons
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 p-4">
                        <div>
                          <span className="text-lg font-extrabold text-[#101D36]">
                            {formatInr(effective)}
                          </span>
                          {salePrice > 0 && regPrice > salePrice && (
                            <span className="ml-2 text-xs text-slate-400 line-through">
                              {formatInr(regPrice)}
                            </span>
                          )}
                        </div>

                        {course.isEnrolled ? (
                          <button
                            type="button"
                            onClick={() => router.push(`/dashboard/courses/${course.id}`)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D7F6F1] px-3.5 py-2 text-xs font-bold text-[#0F6F63]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Enrolled
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBuying}
                            onClick={() => handleBuyCourse(course.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#101D36] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E3154] disabled:opacity-60"
                          >
                            {isBuying ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#35D0BA]" />
                                Processing…
                              </>
                            ) : (
                              <>
                                <CreditCard className="h-3.5 w-3.5 text-[#35D0BA]" />
                                {effective > 0 ? "Enroll & Pay" : "Enroll Free"}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: CODE PLAYGROUND (Gated strictly to Coding & Programming enrollees) */}
        {activeTab === "playground" && (
          hasCodingAccess ? (
            <CodePlayground
              codingEnrollments={codingEnrollments}
              initialLanguage={(() => {
                const param = searchParams.get("lang");
                if (param === "c" || param === "cpp" || param === "python") {
                  return param as PlaygroundLanguage;
                }
                return getDefaultLanguageForEnrollments(codingEnrollments);
              })()}
            />
          ) : (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#101D36] text-[#35D0BA]">
                <Lock className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-[#101D36]">
                Code Editor is for Coding & Programming Courses
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#53647D]">
                The interactive C, C++, and Python code editor is automatically unlocked for students enrolled in a Coding or Programming course.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateToTab("catalog")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#101D36] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E3154]"
                >
                  <ShoppingBag className="h-4 w-4 text-[#35D0BA]" />
                  Explore Coding Courses
                </button>
                <button
                  type="button"
                  onClick={() => navigateToTab("learning")}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#101D36] hover:bg-slate-50"
                >
                  Back to My Courses
                </button>
              </div>
            </div>
          )
        )}

        {activeTab === "certificates" && <StudentCertificatesTab />}

        {/* TAB 4: STUDENT PROFILE */}
        {activeTab === "profile" && (
          <StudentProfileTab
            user={user}
            enrolled={enrolled}
            onUserUpdated={(updated) => setUser(updated)}
            onLogout={handleLogout}
          />
        )}
        </main>
        </div>
      </div>
    </div>
  );
}
