"use client";

import { useEffect, useState } from "react";
import { Award, Check, Clock, Copy, Download, ExternalLink, Share2 } from "lucide-react";
import {
  downloadStudentCertificate,
  fetchStudentCertificates,
  type StudentCertificate,
  type StudentCertificates,
} from "@/lib/api";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const button =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#101D36] hover:bg-slate-50 disabled:opacity-60";

function CertificateCard({ certificate }: { certificate: StudentCertificate }) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const valid = certificate.status === "valid";
  const shareText = `I completed "${certificate.courseName}" with Wellfind Academic. Verify my certificate: ${certificate.verificationUrl}`;

  const download = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadStudentCertificate(certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the certificate.");
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(certificate.verificationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy. Open the verification page and copy its address.");
    }
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-base font-extrabold text-[#101D36]">{certificate.courseName}</h2>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
            valid ? "bg-[#D7F6F1] text-[#0F6F63]" : "bg-red-50 text-red-700"
          }`}
        >
          {valid ? "Valid" : "Revoked"}
        </span>
      </div>
      <p className="mt-1 text-sm text-[#53647D]">
        {certificate.studentName} · Issued {formatDate(certificate.issueDate)}
      </p>
      <p className="mt-1 break-all font-mono text-xs text-[#53647D]">{certificate.certificateId}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {valid && (
          <button type="button" className={`${button} border-[#101D36] !bg-[#101D36] !text-white`} onClick={download} disabled={busy}>
            <Download className="h-3.5 w-3.5" /> {busy ? "Preparing…" : "Download PDF"}
          </button>
        )}
        <a className={button} href={certificate.verificationUrl} target="_blank" rel="noreferrer">
          <ExternalLink className="h-3.5 w-3.5" /> Verify page
        </a>
        {valid && (
          <>
            <button type="button" className={button} onClick={copyLink}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a className={button} href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer">
              <Share2 className="h-3.5 w-3.5" /> WhatsApp
            </a>
            <a
              className={button}
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(certificate.verificationUrl)}`}
              target="_blank"
              rel="noreferrer"
            >
              <Share2 className="h-3.5 w-3.5" /> LinkedIn
            </a>
          </>
        )}
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </article>
  );
}

export function StudentCertificatesTab() {
  const [data, setData] = useState<StudentCertificates | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchStudentCertificates()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load certificates.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#101D36]">My Certificates</h1>
        <p className="mt-1 text-sm text-[#53647D]">
          Course completion certificates issued by Wellfind Academic. Anyone can verify them with the link or QR code.
        </p>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!error && !data && <p className="text-sm text-[#53647D]">Loading certificates…</p>}

      {data?.pending.map((p) => (
        <div key={p.enrollmentId} className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            You completed <b>{p.courseName}</b>. Our team is checking your work; the certificate appears here after approval.
          </span>
        </div>
      ))}

      {data && data.certificates.length === 0 && data.pending.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Award className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-[#344054]">No certificates yet</p>
          <p className="mt-1 text-sm text-[#53647D]">Finish all lessons and questions of a course to request one.</p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {data?.certificates.map((c) => (
          <CertificateCard key={c.id} certificate={c} />
        ))}
      </div>
    </div>
  );
}
