import Image from "next/image";
import { BookOpen, CheckSquare, Code2, GraduationCap, Headphones, Languages, MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoginForm } from "@/components/LoginForm";
import { HeroZoomStage } from "@/components/HeroZoomStage";
import { JsonLd, buildFaqJsonLd } from "@/components/JsonLd";
import {
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
  getWhatsAppUrl,
  LANDING_FAQS,
  siteConfig,
} from "@/config/site";

export default function StudentsLandingPage() {
  return (
    <>
      <JsonLd data={buildFaqJsonLd()} />
      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Hero Section: same #101D36 background as Header */}
        <HeroZoomStage>
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8">
            {/* Left Side: Simple, clear text */}
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-[#35D0BA]">
                Wellfind Academic • Student Learning Portal
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Serious Online Learning, Made Simple.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Sign in to access your enrolled skill courses, structured
                lessons, study notes, and practice questions. Class 1 to 10
                school learning will also be added here soon.
              </p>
              <div className="mt-6">
                <a
                  href={siteConfig.mainSiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-slate-300 underline decoration-slate-500 underline-offset-4 hover:text-white"
                >
                  Looking for home tuition? Visit wellfindacademic.com
                </a>
              </div>
            </div>

            {/* Right Side: Student Login Form with Girl (top-left) & Boy (leaning right edge) */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto w-full max-w-[535px] pt-24 sm:pt-28 sm:pr-32 md:pr-40 lg:ml-auto lg:mr-0 lg:pt-24">
                {/* Soft teal decorative accent behind top-left & right */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-2 top-16 h-24 w-48 -rotate-6 rounded-full bg-[#35D0BA]/20 blur-sm sm:top-20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-12 top-16 hidden h-28 w-44 rotate-12 rounded-full bg-[#35D0BA]/15 blur-sm sm:block"
                />

                {/* Girl reading with tablet & book — raised higher above top-left of card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-4 left-0 z-0 w-44 select-none sm:-top-5 sm:left-1 sm:w-52 md:w-56"
                >
                  <Image
                    src="/Student-Reading-with-Tablet-and-Book.png"
                    alt=""
                    width={240}
                    height={190}
                    className="h-auto w-full object-contain drop-shadow-xl"
                    priority
                  />
                </div>

                {/* Boy typing on laptop — tucked tightly against the right edge of the card */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 right-0 z-0 hidden w-48 select-none sm:block md:w-52"
                >
                  <Image
                    src="/Student-Typing-on-Laptop.png"
                    alt=""
                    width={260}
                    height={390}
                    className="h-auto w-full object-contain drop-shadow-2xl"
                    priority
                  />
                </div>

                {/* Login Card */}
                <div data-hero-login-card className="relative z-10 w-full max-w-[390px]">
                  <LoginForm compact />
                </div>
              </div>
            </div>
          </div>
        </HeroZoomStage>

        {/* Simple Portal Overview */}
        <section id="portal" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold text-[#101D36] sm:text-2xl">
            What is inside your dashboard
          </h2>
          <p className="mt-1.5 text-sm text-[#53647D]">
            Everything you need to study without distractions.
          </p>

          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <div className="flex items-start gap-4 p-6">
              <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  Enrolled Online Courses &amp; Modular Lessons
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Open your active courses, watch lesson videos, and read
                  step-by-step modules, code examples, and PDF-ready notes
                  without distractions.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6">
              <Languages className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  3 Reading Modes: English, Hinglish &amp; Quick Summary
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Switch every section between standard <strong>English</strong>,
                  easy-to-understand <strong>Hinglish</strong>, and crisp
                  bullet-point <strong>Quick Summary</strong> for fast revision
                  before tests.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6">
              <Headphones className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  Audio Listener with Live Text Highlight &amp; Auto-Scroll
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Don&apos;t feel like reading? Tap the Headphones icon in
                  English mode to listen to the lesson while each spoken line
                  highlights and auto-scrolls smoothly on your screen.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6">
              <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  Chapter Practice Questions &amp; Progress Tracking
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Attempt interactive MCQ quizzes with instant scores, write
                  short &amp; long descriptive answers, and track your real-time
                  course completion progress across all devices.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6">
              <Code2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  Inbuilt Code Editor &amp; Compiler (For Coding Courses)
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Enrolled in a programming course? Write, run, and test{" "}
                  <strong>C</strong>, <strong>C++</strong>, and{" "}
                  <strong>Python</strong> code directly inside your dashboard
                  with a full VS Code-style editor and switchable terminal.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-6">
              <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[#0F6F63]" />
              <div>
                <h3 className="text-base font-semibold text-[#101D36]">
                  Class 1–10 School Learning (Coming Soon)
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53647D]">
                  Currently focused on skill-based online courses. Academic
                  subjects for Classes 1 to 10 will be added to this same
                  account in the next phase.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Student Login FAQs (SEO & Student Help) */}
        <section id="faq" className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
          <h2 className="text-xl font-bold text-[#101D36] sm:text-2xl">
            Wellfind Academic Student Login — FAQs
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {LANDING_FAQS.slice(0, 4).map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <h3 className="text-sm font-bold text-[#101D36]">{faq.question}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#53647D]">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Simple Support Strip */}
        <section id="support" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-[#101D36]">
                Need help logging in?
              </h2>
              <p className="mt-1 text-sm text-[#53647D]">
                Call {CONTACT_PHONE_DISPLAY} or email {CONTACT_EMAIL}
              </p>
            </div>
            <a
              href={getWhatsAppUrl(
                "Hi Wellfind Academic, I need help with my Student Portal login."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 self-start rounded-lg bg-[#101D36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3154] sm:self-auto"
            >
              <MessageCircle className="h-4 w-4 text-[#35D0BA]" />
              WhatsApp Support
            </a>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
