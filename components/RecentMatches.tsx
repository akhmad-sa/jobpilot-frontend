"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe2,
  HelpCircle,
  Sparkles,
  X,
} from "lucide-react";

export interface JobMatchItem {
  id: string;
  role: string;
  company: string;
  country: string;
  city: string;
  workMode: string;
  matchScore: number;
  visaStatus: "Evidence Verified" | "Unknown";
  pipelineStage: string;
  source: string;
  summary: string;
}

const SAMPLE_MATCHES: JobMatchItem[] = [
  {
    id: "job-1",
    role: "Senior Backend Engineer (Python / FastAPI)",
    company: "Nordcloud Systems GmbH",
    country: "Germany",
    city: "Berlin",
    workMode: "Hybrid",
    matchScore: 92,
    visaStatus: "Evidence Verified",
    pipelineStage: "Awaiting Approval",
    source: "Gmail Alert · LinkedIn",
    summary:
      "Strong match with FastAPI, PostgreSQL, pgvector, and containerized backend deployment. Job description explicitly mentions EU Blue Card relocation support.",
  },
  {
    id: "job-2",
    role: "Platform & Infrastructure Engineer",
    company: "Aalto Cloud Oy",
    country: "Finland",
    city: "Helsinki",
    workMode: "Relocation",
    matchScore: 89,
    visaStatus: "Evidence Verified",
    pipelineStage: "Shortlisted",
    source: "Direct Career RSS",
    summary:
      "Matches Linux/Docker operations, reverse proxy architecture, and Python automation. Employer lists English-first engineering team and permit sponsorship.",
  },
  {
    id: "job-3",
    role: "AI Pipeline & Backend Developer",
    company: "Tallinn Data Labs",
    country: "Estonia",
    city: "Tallinn",
    workMode: "Hybrid",
    matchScore: 87,
    visaStatus: "Evidence Verified",
    pipelineStage: "Drafting CV",
    source: "Gmail Alert · Otta",
    summary:
      "High overlap with semantic search pipelines, LLM routing, and structured data extraction. Verified Estonian startup visa eligibility.",
  },
  {
    id: "job-4",
    role: "Full-Stack Software Engineer",
    company: "Southern Cross Digital",
    country: "New Zealand",
    city: "Auckland",
    workMode: "On-site",
    matchScore: 81,
    visaStatus: "Unknown",
    pipelineStage: "Needs Review",
    source: "Manual Bookmark",
    summary:
      "Next.js + TypeScript + Python stack aligns well. Accredited Employer Work Visa sponsorship is not explicitly stated in the posting and requires verification.",
  },
];

type FilterMode = "all" | "high" | "verified";

export function RecentMatches() {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selectedJob, setSelectedJob] = useState<JobMatchItem | null>(null);
  const [approvedIds, setApprovedIds] = useState<string[]>([]);

  const filteredMatches = SAMPLE_MATCHES.filter((item) => {
    if (filter === "high") return item.matchScore >= 85;
    if (filter === "verified") return item.visaStatus === "Evidence Verified";
    return true;
  });

  const toggleApprove = (id: string) => {
    setApprovedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent High-Priority Matches &amp; Pipeline
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              Preview Data
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked opportunities across target countries awaiting review or CV
            tailoring.
          </p>
        </div>

        <div className="inline-flex self-start rounded-lg border border-slate-200/80 bg-slate-50 p-0.5 text-xs">
          {[
            { id: "all", label: "All" },
            { id: "high", label: "85+ Match" },
            { id: "verified", label: "Visa Verified" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as FilterMode)}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                filter === tab.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {filteredMatches.map((job) => {
          const isApproved = approvedIds.includes(job.id);
          const isHighScore = job.matchScore >= 85;
          const isVerified = job.visaStatus === "Evidence Verified";

          return (
            <div
              key={job.id}
              className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isHighScore
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20"
                        : "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/15"
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                    {job.matchScore}% Match
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isVerified
                        ? "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20"
                        : "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20"
                    }`}
                  >
                    {isVerified ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <HelpCircle className="h-3 w-3" />
                    )}
                    {job.visaStatus}
                  </span>

                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Globe2 className="h-3 w-3 text-slate-400" />
                    {job.country}
                  </span>
                </div>

                <h3 className="mt-2 truncate text-sm font-semibold text-slate-900">
                  {job.role}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {job.company}
                  </span>
                  <span>
                    {job.city} · {job.workMode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Clock className="h-3 w-3" />
                    {isApproved ? "Approved for Tailoring" : job.pipelineStage}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  Review
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3 text-xs text-slate-500">
        <span>Showing {filteredMatches.length} of 4 sample matches</span>
        <span className="font-medium text-slate-600">
          Human-in-the-loop approval required before submission
        </span>
      </div>

      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                    {selectedJob.matchScore}% Match
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {selectedJob.country} · {selectedJob.city}
                  </span>
                </div>
                <h3
                  id="review-modal-title"
                  className="mt-2 text-base font-semibold text-slate-900"
                >
                  {selectedJob.role}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedJob.company} · Source: {selectedJob.source}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close review modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Visa Sponsorship</span>
                <span className="font-medium text-slate-900">
                  {selectedJob.visaStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Pipeline Status</span>
                <span className="font-medium text-slate-900">
                  {approvedIds.includes(selectedJob.id)
                    ? "Approved for Tailoring"
                    : selectedJob.pipelineStage}
                </span>
              </div>
              <p className="border-t border-slate-200/80 pt-3 leading-relaxed text-slate-600">
                {selectedJob.summary}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleApprove(selectedJob.id);
                  setSelectedJob(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {approvedIds.includes(selectedJob.id)
                  ? "Revert Approval"
                  : "Approve for CV Tailoring"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
