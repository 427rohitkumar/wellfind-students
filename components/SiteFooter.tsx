import Link from "next/link";
import Image from "next/image";
import {
  siteConfig,
  CONTACT_EMAIL,
  CONTACT_PHONE_DISPLAY,
} from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#1E3154] bg-[#101D36] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div>
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/horizontal-logo.png"
                alt="Wellfind Academic"
                width={200}
                height={48}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="mt-3 max-w-sm text-sm text-slate-300">
              Student learning portal for Wellfind Academic online courses.
            </p>
          </div>

          <div className="flex flex-wrap gap-10 text-sm">
            <div>
              <p className="font-semibold text-white">Portal</p>
              <ul className="mt-2.5 space-y-2 text-slate-300">
                <li>
                  <Link href="/login" className="hover:text-[#35D0BA]">
                    Student Login
                  </Link>
                </li>
                <li>
                  <a
                    href={siteConfig.mainSiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#35D0BA]"
                  >
                    wellfindacademic.com
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-white">Support</p>
              <ul className="mt-2.5 space-y-2 text-slate-300">
                <li>
                  <a
                    href={`tel:${CONTACT_PHONE_DISPLAY.replace(/\s+/g, "")}`}
                    className="hover:text-[#35D0BA]"
                  >
                    {CONTACT_PHONE_DISPLAY}
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="hover:text-[#35D0BA]"
                  >
                    {CONTACT_EMAIL}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 Wellfind Academic. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a
              href={`${siteConfig.mainSiteUrl}/privacy-policy`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              Privacy Policy
            </a>
            <a
              href={`${siteConfig.mainSiteUrl}/terms-and-conditions`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              Terms & Conditions
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
