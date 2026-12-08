export const CONTACT_EMAIL = "contact@wellfindacademic.com";
export const CONTACT_PHONE_DISPLAY = "+91 9625975834";
export const CONTACT_PHONE_E164 = "+919625975834";
export const CONTACT_PHONE_SCHEMA = "+91-9625975834";
export const CONTACT_WHATSAPP_NUMBER = "919625975834";
export const WHATSAPP_BASE_URL = `https://wa.me/${CONTACT_WHATSAPP_NUMBER}`;
export const MAIN_SITE_URL = "https://www.wellfindacademic.com";

export function getWhatsAppUrl(message?: string): string {
  if (!message) return WHATSAPP_BASE_URL;
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(message)}`;
}

export const siteConfig = {
  name: "Wellfind Academic Students",
  brandName: "Wellfind Academic",
  shortName: "Wellfind",
  tagline: "Serious Online Learning, Built for Real Student Growth",
  subTagline:
    "Structured online courses, hands-on coding & skill mastery, and guided student progress — with Class 1 to 10 academic learning coming soon.",
  description:
    "Official Wellfind Academic Student Login Portal (students.wellfindacademic.com). Sign in with your student ID, email, or phone number to access your online courses, structured modules, and learning dashboard.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://students.wellfindacademic.com",
  mainSiteUrl: MAIN_SITE_URL,
  apiUrl: (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3004").replace(/\/$/, ""),
  alternateNames: [
    "Wellfind",
    "Wellfind Academic",
    "Wellfind Students",
    "Wellfind Academic Student Login",
    "Wellfind Student Login",
    "Login Portal for Wellfind",
  ],
  ogImage: `${process.env.NEXT_PUBLIC_SITE_URL || "https://students.wellfindacademic.com"}/opengraph-image`,
  socialLinks: [
    { label: "Instagram", url: "https://www.instagram.com/wellfindacademic" },
    { label: "Facebook", url: "https://www.facebook.com/wellfindacademic" },
    { label: "YouTube", url: "https://www.youtube.com/@wellfindacademic" },
    { label: "LinkedIn", url: "https://www.linkedin.com/company/wellfind-academic" },
  ],
  contact: {
    phone: CONTACT_PHONE_DISPLAY,
    whatsapp: CONTACT_WHATSAPP_NUMBER,
    email: CONTACT_EMAIL,
  },
  navLinks: [
    { label: "Courses", href: "/#portal" },
    { label: "Support", href: "/#support" },
  ],
} as const;

export interface LandingFaq {
  question: string;
  answer: string;
}

export const LANDING_FAQS: LandingFaq[] = [
  {
    question: "Who is students.wellfindacademic.com built for?",
    answer:
      "It is built for students who want serious, structured online learning—starting with practical skill courses (programming, logic building, tech & career skills) and expanding soon to Class 1–10 school academics.",
  },
  {
    question: "How do I log in and access my courses?",
    answer:
      "Click Student Login in the top navigation, sign in with your registered email or phone number and password, and your personal dashboard will immediately unlock your enrolled courses, video lessons, notes, and practice sets.",
  },
  {
    question: "Can I enroll in new courses directly from my student dashboard?",
    answer:
      "Yes. Once logged in, you can browse the published course catalog inside your dashboard, check syllabus modules and validity, and enroll securely via Razorpay to unlock lessons right away.",
  },
  {
    question: "Will Class 1 to 10 school learning also be available here?",
    answer:
      "Yes! Our first focus is serious skill-based online courses. In the upcoming phase, structured Class 1 to 10 academic modules, chapter notes, and assessments from Wellfind Academic will also live inside this same student portal.",
  },
  {
    question: "What if I need help with my account or course access?",
    answer:
      "You can reach our support team anytime via WhatsApp (+91 9625975834) or email at contact@wellfindacademic.com.",
  },
];

export interface ShowcaseCourse {
  id: string;
  title: string;
  category: string;
  level: string;
  duration: string;
  modulesCount: string;
  description: string;
  highlights: string[];
}

export const SHOWCASE_COURSES: ShowcaseCourse[] = [
  {
    id: "c-programming",
    title: "C Programming & Logic Building: From Scratch to Systems",
    category: "IT & Programming",
    level: "Beginner to Intermediate",
    duration: "Structured Self-Paced",
    modulesCount: "14 Core Modules",
    description:
      "Master programming fundamentals, memory, pointers, loops, functions, and problem-solving logic without shortcuts.",
    highlights: ["Step-by-step code walkthroughs", "Practice problems per module", "Systems-first mindset"],
  },
  {
    id: "cpp-foundation",
    title: "C++ Foundation & Problem Solving",
    category: "IT & Programming",
    level: "Beginner to Intermediate",
    duration: "3 Months Access",
    modulesCount: "Guided Modules",
    description:
      "Build strong object-oriented programming habits, STL fluency, and algorithmic thinking for school, college, and competitions.",
    highlights: ["OOP & STL clarity", "Structured exercises", "Concept-first explanations"],
  },
  {
    id: "future-academics",
    title: "Class 1–10 Academic Mastery Tracks (Coming Soon)",
    category: "School Academics",
    level: "Class 1 to Class 10",
    duration: "Full Academic Year",
    modulesCount: "Chapter-Wise",
    description:
      "Board-aligned Mathematics, Science, and foundational concepts synced with Wellfind Academic’s one-to-one teaching system.",
    highlights: ["CBSE / ICSE / Bihar Board", "Chapter notes & tests", "Integrated progress tracking"],
  },
];
