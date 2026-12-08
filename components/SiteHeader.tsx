"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getStoredToken } from "@/lib/api";

const emptySubscribe = () => () => {};

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLoggedIn = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getStoredToken()),
    () => false
  );

  return (
    <header className="sticky top-0 z-40 w-full border-t-4 border-t-[#35D0BA] border-b border-[#1E3154]/60 bg-[#101D36]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:h-18 md:h-20 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/horizontal-logo.png"
            alt="Wellfind Academic"
            width={240}
            height={56}
            className="h-11 w-auto object-contain sm:h-12 md:h-[52px]"
            priority
          />
        </Link>

        {/* Simple Nav */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary">
          {siteConfig.navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              {item.label}
            </Link>
          ))}
          <a
            href={siteConfig.mainSiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            Main Website
          </a>
          <Link
            href={isLoggedIn ? "/dashboard" : "/login"}
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            {isLoggedIn ? "Dashboard" : "Login"}
          </Link>
          <a
            href={`${siteConfig.mainSiteUrl}/courses`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-[#35D0BA] px-4 py-2 text-sm font-semibold text-[#101D36] transition-colors hover:bg-[#2BBFA9]"
          >
            Explore Courses
          </a>
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-200 hover:bg-[#1B2B47] md:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-[#1E3154] bg-[#0A1324] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {siteConfig.navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-[#1B2B47]"
              >
                {item.label}
              </Link>
            ))}
            <a
              href={siteConfig.mainSiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1B2B47]"
            >
              Main Website
            </a>
            <Link
              href={isLoggedIn ? "/dashboard" : "/login"}
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-[#1B2B47]"
            >
              {isLoggedIn ? "Dashboard" : "Login"}
            </Link>
            <a
              href={`${siteConfig.mainSiteUrl}/courses`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="mt-2 rounded-lg bg-[#35D0BA] px-4 py-2.5 text-center text-sm font-semibold text-[#101D36]"
            >
              Explore Courses
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
