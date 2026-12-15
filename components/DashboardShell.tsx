"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Compass,
  Globe,
  Layers,
  Radar,
  Sparkles,
} from "lucide-react";
import {
  checkBackendHealth,
  fetchDiscoveredJobs,
  fetchJobSources,
  type BackendHealth,
  type DiscoveredJobItem,
  type JobSourceItem,
} from "@/lib/api";
import { DiscoveredJobs } from "./DiscoveredJobs";
import { IntegrationStatus } from "./IntegrationStatus";
import { MetricCard } from "./MetricCard";
import { NAV_ITEMS, Sidebar, type NavId } from "./Sidebar";
import { Topbar } from "./Topbar";

interface DashboardShellProps {
  initialHealth: BackendHealth;
}

const MODULE_DESCRIPTIONS: Record<
  Exclude<NavId, "dashboard" | "discovery">,
  { phase: string; summary: string; capabilities: string[] }
> = {
  applications: {
    phase: "Phase 4 — Human-in-the-Loop Pipeline",
    summary:
      "Track every application stage from draft tailoring to approval, submission, and interview outcomes.",
    capabilities: [
      "Mandatory user approval gate before submission",
      "Tailored CV & cover letter version history",
      "Interview invitation and response tracking",
    ],
  },
  profile: {
    phase: "Phase 3 — Candidate Profile & pgvector",
    summary:
      "Manage your master CV, verified skills, language proficiency, and vector embeddings for semantic job matching.",
    capabilities: [
      "Structured CV & skill parser",
      "pgvector semantic similarity scoring",
      "Skill gap detection per target role",
    ],
  },
  countries: {
    phase: "Phase 3 — Country Intelligence Modules",
    summary:
      "Structured work authorization, salary benchmarks, and recognition rules for Germany, Finland, Estonia, and New Zealand.",
    capabilities: [
      "EU Blue Card & national visa pathways",
      "Source URL, effective date & confidence tags",
      "Language & degree recognition references",
    ],
  },
  settings: {
    phase: "Phase 1–2 — Workspace & LLM Configuration",
    summary:
      "Configure OpenRouter LLM routing, notification preferences, and encrypted integration credentials.",
    capabilities: [
      "OpenRouter model selection & fallback routing",
      "Backend FastAPI & PostgreSQL health diagnostics",
      "Encrypted OAuth token & backup status",
    ],
  },
};

export function DashboardShell({ initialHealth }: DashboardShellProps) {
  const [activeNav, setActiveNav] = useState<NavId>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<BackendHealth>(initialHealth);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [jobs, setJobs] = useState<DiscoveredJobItem[]>([]);
  const [sources, setSources] = useState<JobSourceItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const refreshHealth = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const latest = await checkBackendHealth();
      setHealth(latest);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const loadPhase2Data = useCallback(async () => {
    setLoadingData(true);
    try {
      const [jobsData, sourcesData] = await Promise.all([
        fetchDiscoveredJobs(30),
        fetchJobSources(),
      ]);
      setJobs(jobsData);
      setSources(sourcesData);
    } catch {
      // Penanganan sesi 401 sudah ditangani otomatis oleh apiFetch
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadPhase2Data();
  }, [loadPhase2Data]);

  useEffect(() => {
    const timer = setInterval(() => {
      void refreshHealth();
    }, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth]);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  const subtitle =
    activeNav === "dashboard"
      ? "Personal Job Hunting Intelligence Platform — Overview & Pipeline"
      : activeNav === "discovery"
      ? "Phase 2 — Multi-Source Job Directory & Email Ingestion"
      : MODULE_DESCRIPTIONS[activeNav].phase;

  // Kalkulasi metrik nyata dari data PostgreSQL Fase 2
  const remoteJobsCount = jobs.filter((j) => j.is_remote).length;
  const activeSourcesCount = sources.filter((s) => s.is_active).length;
  const uniqueProvidersCount = new Set(
    jobs.map((j) => j.provider).filter(Boolean)
  ).size;
  const discoveredQueueCount = jobs.filter(
    (j) => j.status === "DISCOVERED"
  ).length;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          title={currentItem.label}
          subtitle={subtitle}
          health={health}
          isRefreshing={isRefreshing}
          onRefreshHealth={() => {
            void refreshHealth();
            void loadPhase2Data();
          }}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeNav === "dashboard" ? (
            <>
              <section
                aria-label="Key Performance Indicators"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
              >
                <MetricCard
                  label="Total Jobs Discovered"
                  value={loadingData ? "..." : String(jobs.length)}
                  trend={
                    uniqueProvidersCount > 0
                      ? `${uniqueProvidersCount} channels`
                      : "Standby"
                  }
                  trendTone={jobs.length > 0 ? "positive" : "neutral"}
                  subtitle="Deduplicated via SHA-256"
                  icon={Radar}
                />
                <MetricCard
                  label="Remote Opportunities"
                  value={loadingData ? "..." : String(remoteJobsCount)}
                  trend={
                    jobs.length > 0
                      ? `${Math.round((remoteJobsCount / jobs.length) * 100)}% remote`
                      : "0%"
                  }
                  trendTone={remoteJobsCount > 0 ? "positive" : "neutral"}
                  subtitle="Global & cross-border roles"
                  icon={Globe}
                />
                <MetricCard
                  label="Connected Sources"
                  value={loadingData ? "..." : String(activeSourcesCount)}
                  trend={activeSourcesCount > 0 ? "Active sync" : "Add source"}
                  trendTone={activeSourcesCount > 0 ? "positive" : "warning"}
                  subtitle="Email & Job Directories"
                  icon={Layers}
                />
                <MetricCard
                  label="Ready for AI Scoring"
                  value={loadingData ? "..." : String(discoveredQueueCount)}
                  trend="Phase 3 Queue"
                  trendTone="neutral"
                  subtitle="Status: DISCOVERED"
                  icon={Sparkles}
                />
              </section>

              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <DiscoveredJobs
                    jobs={jobs}
                    loading={loadingData}
                    onRefresh={() => void loadPhase2Data()}
                  />
                </div>
                <div className="lg:col-span-1">
                  <IntegrationStatus
                    health={health}
                    onSourcesChanged={() => void loadPhase2Data()}
                  />
                </div>
              </section>
            </>
          ) : activeNav === "discovery" ? (
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <DiscoveredJobs
                  jobs={jobs}
                  loading={loadingData}
                  onRefresh={() => void loadPhase2Data()}
                />
              </div>
              <div className="lg:col-span-1">
                <IntegrationStatus
                  health={health}
                  onSourcesChanged={() => void loadPhase2Data()}
                />
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    <Compass className="h-3.5 w-3.5 text-slate-500" />
                    {MODULE_DESCRIPTIONS[activeNav].phase}
                  </span>
                  <h2 className="mt-3 text-lg font-semibold text-slate-900">
                    {currentItem.label}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {MODULE_DESCRIPTIONS[activeNav].summary}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveNav("dashboard")}
                  className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Dashboard
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {MODULE_DESCRIPTIONS[activeNav].capabilities.map((cap) => (
                  <div
                    key={cap}
                    className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-4 text-xs font-medium text-slate-700"
                  >
                    {cap}
                  </div>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}