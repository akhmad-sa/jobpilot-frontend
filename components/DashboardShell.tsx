"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Briefcase,
  CheckSquare,
  Compass,
  Radar,
  Sparkles,
} from "lucide-react";
import { checkBackendHealth, type BackendHealth } from "@/lib/api";
import { IntegrationStatus } from "./IntegrationStatus";
import { MetricCard } from "./MetricCard";
import { RecentMatches } from "./RecentMatches";
import { NAV_ITEMS, Sidebar, type NavId } from "./Sidebar";
import { Topbar } from "./Topbar";

interface DashboardShellProps {
  initialHealth: BackendHealth;
}

const MODULE_DESCRIPTIONS: Record<
  Exclude<NavId, "dashboard">,
  { phase: string; summary: string; capabilities: string[] }
> = {
  discovery: {
    phase: "Phase 2 — Email & Feed Intelligence",
    summary:
      "Automated extraction, deduplication, and visa-signal parsing from Gmail job alerts and curated RSS/career feeds.",
    capabilities: [
      "Gmail OAuth2 / IMAP alert parsing",
      "Duplicate job detection across sources",
      "Visa sponsorship evidence classification",
    ],
  },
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

  const refreshHealth = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const latest = await checkBackendHealth();
      setHealth(latest);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void refreshHealth();
    }, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth]);

  const currentItem =
    NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];

  const subtitle =
    activeNav === "dashboard"
      ? "Personal Job Hunting Intelligence Platform — Overview & Pipeline"
      : MODULE_DESCRIPTIONS[activeNav].phase;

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
          onRefreshHealth={() => void refreshHealth()}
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
                  value="24"
                  trend="+6 this week"
                  trendTone="positive"
                  subtitle="Across 4 target countries"
                  icon={Radar}
                />
                <MetricCard
                  label="High-Priority Matches (85+)"
                  value="3"
                  trend="89% avg"
                  trendTone="positive"
                  subtitle="Semantic & visa fit verified"
                  icon={Sparkles}
                />
                <MetricCard
                  label="Awaiting Approval"
                  value="2"
                  trend="Action needed"
                  trendTone="warning"
                  subtitle="Human review before tailoring"
                  icon={CheckSquare}
                />
                <MetricCard
                  label="Applications in Progress"
                  value="1"
                  trend="Drafting CV"
                  trendTone="neutral"
                  subtitle="Active pipeline stage"
                  icon={Briefcase}
                />
              </section>

              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <RecentMatches />
                </div>
                <div className="lg:col-span-1">
                  <IntegrationStatus health={health} />
                </div>
              </section>
            </>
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
