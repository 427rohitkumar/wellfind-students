"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";

interface HeroZoomStageProps {
  children: ReactNode;
}

/**
 * Full-viewport spring expansion when the student focuses the login form:
 * stays zoomed in across input switches, whitespace clicks inside the card,
 * and Login button loading/disabled states; only zooms out when the user
 * clicks/touches outside the form card or moves focus outside it.
 */
export function HeroZoomStage({ children }: HeroZoomStageProps) {
  const [focused, setFocused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const activate = () => {
    setFocused(true);
    if (typeof window !== "undefined" && window.scrollY > 10) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (!focused) return undefined;

    const handleOutsidePointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest("[data-hero-login-card]")) {
        setFocused(false);
      }
    };

    const handleFocusIn = (e: globalThis.FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest("[data-hero-login-card]")) {
        setFocused(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFocused(false);
    };

    document.addEventListener("pointerdown", handleOutsidePointer, true);
    document.addEventListener("focusin", handleFocusIn, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer, true);
      document.removeEventListener("focusin", handleFocusIn, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [focused]);

  const handleFocusCapture = (e: FocusEvent<HTMLElement>) => {
    if (e.target.closest("[data-hero-login-card]")) {
      activate();
    }
  };

  return (
    <section
      ref={sectionRef}
      onFocusCapture={handleFocusCapture}
      className={`relative flex items-center overflow-hidden border-b border-[#1E3154] bg-[#101D36] text-white transition-[min-height,margin-top] duration-700 ease-[cubic-bezier(0.22,1.25,0.36,1)] ${
        focused
          ? "z-50 -mt-16 min-h-[100dvh] sm:-mt-[72px] md:-mt-20"
          : "z-10 mt-0 min-h-[540px]"
      }`}
    >
      <div
        className={`w-full origin-center transition-transform duration-700 ease-[cubic-bezier(0.22,1.25,0.36,1)] will-change-transform ${
          focused
            ? "scale-[1.02] sm:scale-[1.08] md:scale-[1.18] lg:scale-[1.24] xl:scale-[1.26]"
            : "scale-100"
        }`}
      >
        {children}
      </div>
    </section>
  );
}
