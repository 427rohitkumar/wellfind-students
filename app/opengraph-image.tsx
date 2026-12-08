/* eslint-disable @next/next/no-img-element */
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Wellfind Academic Student Login — Serious Online Learning, Made Simple.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function toDataUri(relPath: string): string {
  const full = path.join(process.cwd(), "public", relPath);
  const buf = fs.readFileSync(full);
  return `data:image/png;base64,${buf.toString("base64")}`;
}

export default function OpenGraphImage() {
  const girlSrc = toDataUri("Student-Reading-with-Tablet-and-Book.png");
  const boySrc = toDataUri("Student-Typing-on-Laptop.png");
  const logoSrc = toDataUri("icon-logo-wellfind.png");

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#101D36",
          padding: "48px 64px",
          position: "relative",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {/* Top teal accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundColor: "#35D0BA",
            display: "flex",
          }}
        />

        {/* Soft teal ambient glows */}
        <div
          style={{
            position: "absolute",
            right: "110px",
            top: "120px",
            width: "220px",
            height: "220px",
            borderRadius: "9999px",
            backgroundColor: "rgba(53, 208, 186, 0.14)",
            display: "flex",
          }}
        />

        {/* Left Column: Brand + Hero Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "520px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "22px",
            }}
          >
            <img
              src={logoSrc}
              width={40}
              height={40}
              alt=""
              style={{ objectFit: "contain" }}
            />
            <span
              style={{
                color: "#35D0BA",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              Wellfind Academic • Student Learning Portal
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              color: "#FFFFFF",
              fontSize: "54px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.02em",
            }}
          >
            <span>Serious Online</span>
            <span>Learning, Made</span>
            <span>Simple.</span>
          </div>

          <div
            style={{
              marginTop: "20px",
              color: "#CBD5E1",
              fontSize: "20px",
              lineHeight: 1.5,
              display: "flex",
            }}
          >
            Sign in to access your enrolled courses, English/Hinglish notes,
            audio lessons, and practice questions.
          </div>

          <div
            style={{
              marginTop: "22px",
              color: "#35D0BA",
              fontSize: "17px",
              fontWeight: 700,
              display: "flex",
            }}
          >
            students.wellfindacademic.com
          </div>
        </div>

        {/* Right Column: Clean Login Card + Girl (top-left) + Boy (right) */}
        <div
          style={{
            display: "flex",
            position: "relative",
            width: "490px",
            height: "520px",
            alignItems: "flex-end",
            justifyContent: "flex-start",
          }}
        >
          {/* Girl peeking behind top-left of card */}
          <img
            src={girlSrc}
            width={215}
            height={175}
            alt=""
            style={{
              position: "absolute",
              top: "10px",
              left: "12px",
              objectFit: "contain",
            }}
          />

          {/* Boy standing on right edge */}
          <img
            src={boySrc}
            width={205}
            height={325}
            alt=""
            style={{
              position: "absolute",
              bottom: "12px",
              right: "0px",
              objectFit: "contain",
            }}
          />

          {/* Clean Student Login Card */}
          <div
            style={{
              width: "345px",
              backgroundColor: "#FFFFFF",
              borderRadius: "20px",
              padding: "26px 26px 24px",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 24px 48px rgba(0, 0, 0, 0.35)",
              marginBottom: "18px",
              position: "relative",
            }}
          >
            <span
              style={{
                fontSize: "22px",
                fontWeight: 800,
                color: "#101D36",
              }}
            >
              Student Login
            </span>
            <span
              style={{
                marginTop: "4px",
                fontSize: "13px",
                color: "#53647D",
              }}
            >
              Sign in to open your courses and dashboard.
            </span>

            <span
              style={{
                marginTop: "18px",
                fontSize: "12px",
                fontWeight: 700,
                color: "#344054",
              }}
            >
              Username / Email or Phone
            </span>
            <div
              style={{
                marginTop: "6px",
                height: "42px",
                borderRadius: "10px",
                border: "1.5px solid #35D0BA",
                backgroundColor: "#F8FAFC",
                display: "flex",
                alignItems: "center",
                padding: "0 12px",
                fontSize: "13px",
                color: "#64748B",
              }}
            >
              student@wellfindacademic.com
            </div>

            <span
              style={{
                marginTop: "14px",
                fontSize: "12px",
                fontWeight: 700,
                color: "#344054",
              }}
            >
              Password
            </span>
            <div
              style={{
                marginTop: "6px",
                height: "42px",
                borderRadius: "10px",
                border: "1px solid #CBD5E1",
                backgroundColor: "#F8FAFC",
                display: "flex",
                alignItems: "center",
                padding: "0 12px",
                fontSize: "13px",
                color: "#94A3B8",
              }}
            >
              ••••••••••••
            </div>

            <div
              style={{
                marginTop: "18px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#101D36",
                color: "#FFFFFF",
                fontSize: "15px",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              Login →
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
