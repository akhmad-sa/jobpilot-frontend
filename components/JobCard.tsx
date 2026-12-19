"use client";

import { useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Briefcase,
  ExternalLink,
  Globe,
  MapPin,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import type { DiscoveredJobItem } from "@/lib/api";

interface JobCardProps {
  job: DiscoveredJobItem;
  onBack: () => void;
}

const jobTypeStyles: Record<string, string> = {
  remote: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  hybrid: "bg-sky-50 text-sky-700 ring-sky-600/20",
  onsite: "bg-slate-100 text-slate-700 ring-slate-500/20",
};

const enrichmentBadge: Record<string, { label: string; cls: string }> = {
  PENDING_URL_FETCH: {
    label: "Mengambil detail…",
    cls: "bg-sky-50 text-sky-700 ring-sky-600/20",
  },
  ENRICHED: {
    label: "Detail lengkap",
    cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  FALLBACK_HEADLINE: {
    label: "Ringkasan saja",
    cls: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
};

interface ParsedDescription {
  metaPairs: { label: string; value: string }[];
  sections: { heading?: string; paragraphs: string[] }[];
}

const KNOWN_META_LABELS = [
  "Title",
  "Department",
  "Location",
  "Reports to",
  "Employment type",
  "Workplace model",
  "Salary",
  "Compensation",
  "Team",
];

const KNOWN_HEADINGS = [
  "Why this role matters",
  "Who We Are",
  "About Us",
  "About the Role",
  "Your day-to-day responsibilities",
  "Responsibilities",
  "What you'll do",
  "What you will do",
  "What we're looking for",
  "What you'll bring",
  "Qualifications",
  "Requirements",
  "Nice to have",
  "Benefits",
  "What we offer",
  "Why join us",
];

/* Status fallback dianggap jika: */
const FALLBACK_STATUSES = new Set([
  "FALLBACK_HEADLINE",
  "PENDING_URL_FETCH",
  "FAILED",
]);

/* - enrichment_status bukan "ENRICHED"
   - raw_description atau description_preview ada isinya, tapi kurang dari 280 karakter */
function isFallbackJob(job: DiscoveredJobItem): boolean {
  if (job.enrichment_status && FALLBACK_STATUSES.has(job.enrichment_status)) {
    return true;
  }
  const textLen = (job.raw_description || job.description_preview || "").trim().length;
  return job.enrichment_status !== "ENRICHED" && textLen > 0 && textLen < 280;
}

/* Jika source_url valid, gunakan itu. Jika tidak, buat URL pencarian Google dari title + company. */
function getTargetJobUrl(job: DiscoveredJobItem): {
  url: string;
  isDirect: boolean;
} {
  const rawUrl = job.source_url?.trim();
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
    return { url: rawUrl, isDirect: true };
  }
  const query = encodeURIComponent(`${job.title} ${job.company}`.trim());
  return {
    url: `https://www.google.com/search?q=${query}`,
    isDirect: false,
  };
}

/**
 * Merapikan raw_description yang kadang menyatu menjadi 1 baris panjang
 * agar tampil sebagai metadata grid, subheading, dan paragraf terstruktur.
 */
function parseStructuredDescription(raw: string): ParsedDescription {
  if (!raw || !raw.trim()) {
    return { metaPairs: [], sections: [] };
  }

  let text = raw.replace(/\r\n/g, "\n").trim();

  // 1. Sisipkan newline sebelum label metadata umum (mis. "Title :", "Department :")
  const metaRegex = new RegExp(
    `\\s+(?=(?:${KNOWN_META_LABELS.join("|")})\\s*:)`,
    "gi"
  );
  text = text.replace(metaRegex, "\n");

  // 2. Sisipkan pemisah bagian sebelum heading populer
  const headingRegex = new RegExp(
    `\\s+(?=(?:${KNOWN_HEADINGS.join("|")})(?:\\s*:|\\s+[A-Z]))`,
    "gi"
  );
  text = text.replace(headingRegex, "\n\n### ");

  // 3. Jika masih ada kalimat panjang tanpa \n\n, pisah ringan tiap 3 kalimat
  const rawLines = text
    .split("\n")
    .map((ln) => ln.trim())
    .filter(Boolean);

  const metaPairs: { label: string; value: string }[] = [];
  const sections: { heading?: string; paragraphs: string[] }[] = [];
  let currentSection: { heading?: string; paragraphs: string[] } = {
    paragraphs: [],
  };

  for (const line of rawLines) {
    // Deteksi baris metadata "Label : Value"
    const metaMatch = line.match(
      new RegExp(`^(${KNOWN_META_LABELS.join("|")})\\s*:\\s*(.+)$`, "i")
    );
    if (metaMatch && metaMatch[2].length <= 120) {
      metaPairs.push({ label: metaMatch[1], value: metaMatch[2].trim() });
      continue;
    }

    // Deteksi heading hasil sisipan "### ..."
    if (line.startsWith("### ")) {
      if (currentSection.heading || currentSection.paragraphs.length > 0) {
        sections.push(currentSection);
      }
      const cleanHeadingLine = line.replace(/^###\s+/, "");
      const headingColonIdx = cleanHeadingLine.indexOf(":");

      if (headingColonIdx > 0 && headingColonIdx < 45) {
        const headingTitle = cleanHeadingLine.slice(0, headingColonIdx).trim();
        const restBody = cleanHeadingLine.slice(headingColonIdx + 1).trim();
        currentSection = {
          heading: headingTitle,
          paragraphs: restBody ? [restBody] : [],
        };
      } else {
        const matchedHeading = KNOWN_HEADINGS.find((h) =>
          cleanHeadingLine.toLowerCase().startsWith(h.toLowerCase())
        );
        if (matchedHeading && cleanHeadingLine.length > matchedHeading.length) {
          const restBody = cleanHeadingLine
            .slice(matchedHeading.length)
            .replace(/^[\s:–-]+/, "")
            .trim();
          currentSection = {
            heading: matchedHeading,
            paragraphs: restBody ? [restBody] : [],
          };
        } else {
          currentSection = { heading: cleanHeadingLine, paragraphs: [] };
        }
      }
      continue;
    }

    // Pecah paragraf terlalu panjang agar tidak jadi wall of text
    if (line.length > 420) {
      const sentences = line.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [line];
      let chunk = "";
      for (const s of sentences) {
        if ((chunk + s).length > 360 && chunk.trim()) {
          currentSection.paragraphs.push(chunk.trim());
          chunk = s;
        } else {
          chunk += s;
        }
      }
      if (chunk.trim()) currentSection.paragraphs.push(chunk.trim());
    } else {
      currentSection.paragraphs.push(line);
    }
  }

  if (currentSection.heading || currentSection.paragraphs.length > 0) {
    sections.push(currentSection);
  }

  return { metaPairs, sections };
}

export function JobCard({ job, onBack }: JobCardProps) {
  // Tutup dengan tombol Escape & kunci scroll background
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onBack();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onBack]);

const fallbackMode = isFallbackJob(job);
const { url: targetUrl, isDirect } = getTargetJobUrl(job);
const inboxSummary = (
  job.description_preview ||
  job.raw_description ||
  ""
).trim();

  const parsed = useMemo(
    () =>
      fallbackMode
        ? { metaPairs: [], sections: [] }
        : parseStructuredDescription(
            job.raw_description || job.description_preview || ""
          ),
    [fallbackMode, job.raw_description, job.description_preview]
  );

  const locationText = [job.location, job.country_code]
    .filter(Boolean)
    .join(", ");

  const enrichInfo = job.enrichment_status
    ? enrichmentBadge[job.enrichment_status]
    : null;

  const formattedDate = job.discovered_at
    ? new Date(job.discovered_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-detail-title"
      onClick={onBack}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar: Tombol Back & Close */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Discovered Jobs
          </button>

          <button
            type="button"
            onClick={onBack}
            aria-label="Tutup detail lowongan"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body Scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          {/* Header Lowongan */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0">
              <h2
                id="job-detail-title"
                className="text-lg font-bold leading-snug text-slate-900 sm:text-xl"
              >
                {job.title}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {job.company}
                {formattedDate ? (
                  <span className="font-normal text-slate-400">
                    {" "}
                    · Ditemukan {formattedDate}
                  </span>
                ) : null}
              </p>
            </div>

            {job.source_url && (
              <a
                href={targetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-slate-800"
              >
                {isDirect ? "Buka Lowongan" : "Cari Lowongan Asli"}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {/* Badges Utama */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {locationText && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                {locationText}
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium capitalize ring-1 ring-inset ${
                jobTypeStyles[job.job_type] || jobTypeStyles.onsite
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              {job.job_type}
            </span>

            {job.salary && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
                <Wallet className="h-3.5 w-3.5" />
                {job.salary}
              </span>
            )}

            {job.employment_type && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1 text-slate-600 ring-1 ring-inset ring-slate-500/15">
                <Briefcase className="h-3.5 w-3.5" />
                {job.employment_type}
              </span>
            )}

            {job.visa_sponsorship_hint && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1 font-medium text-purple-700 ring-1 ring-inset ring-purple-600/20">
                <Sparkles className="h-3.5 w-3.5" />
                Visa Hint
              </span>
            )}

            {enrichInfo && (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${enrichInfo.cls}`}
              >
                {enrichInfo.label}
              </span>
            )}
          </div>

          {/* Ringkasan Metadata dari Isi Teks (Title, Department, Reports to, dll.) */}
          {parsed.metaPairs.length > 0 && (
            <div className="mt-5 grid grid-cols-1 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2">
              {parsed.metaPairs.map((pair, idx) => (
                <div key={`${pair.label}-${idx}`} className="text-xs">
                  <span className="font-semibold text-slate-500">
                    {pair.label}:{" "}
                  </span>
                  <span className="text-slate-800">{pair.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Isi Deskripsi Terformat */}
          <div className="mt-6 space-y-5">
            {fallbackMode ? (
              <div className="space-y-4 rounded-xl border border-amber-200/80 bg-amber-50/50 p-4 sm:p-5">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-amber-900">
                    Ringkasan Singkat dari Inbox
                  </p>
                  <p className="text-[11px] text-amber-800/80">
                    Detail penuh belum tersedia otomatis. Berikut cuplikan dari email pemberitahuan:
                  </p>
                </div>

                {inboxSummary ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800">
                    {inboxSummary}
                  </p>
                ) : (
                  <p className="text-sm italic text-slate-500">
                    Tidak ada cuplikan deskripsi di dalam email.
                  </p>
                )}

                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 shadow-sm transition hover:bg-slate-50"
                >
                  {isDirect
                    ? "Lihat Detail di Halaman Sebenarnya"
                    : "Cari Lowongan di Google"}
                  <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                </a>
              </div>
            ) : parsed.sections.length > 0 ? (
              parsed.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2">
                  {sec.heading && (
                    <h3 className="border-b border-slate-100 pb-1 text-sm font-semibold text-slate-900">
                      {sec.heading}
                    </h3>
                  )}
                  <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
                    {sec.paragraphs.map((p, pIdx) => (
                      <p key={pIdx} className="whitespace-pre-line">
                        {p}
                      </p>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <p className="text-sm italic text-slate-400">
                Belum ada deskripsi lengkap untuk lowongan ini.
              </p>
            )}
          </div>

          {/* Tags & Label Sumber */}
          {(job.provider || job.user_labels.length > 0 || job.tags.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-4 text-[11px]">
              {job.provider && (
                <span className="rounded bg-slate-100 px-2 py-0.5 font-medium uppercase tracking-wide text-slate-600">
                  {job.provider}
                </span>
              )}
              {job.user_labels.map((label) => (
                <span
                  key={label}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600"
                >
                  {label}
                </span>
              ))}
              {job.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-indigo-50 px-2 py-0.5 text-indigo-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}