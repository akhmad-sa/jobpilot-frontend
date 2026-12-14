"use client";

import { useState } from "react";
import {
  Cpu,
  Database,
  Mail,
  Plus,
  Server,
  Upload,
} from "lucide-react";
import type { BackendHealth } from "@/lib/api";

interface IntegrationStatusProps {
  health: BackendHealth;
}

export function IntegrationStatus({ health }: IntegrationStatusProps) {
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const isHealthy = health.status === "healthy";
  const isDbConnected = health.database === "connected";

  const integrations = [
    {
      name: "Backend FastAPI & PostgreSQL",
      detail: "pgvector semantic index · internal Docker net",
      statusText:
        isHealthy && isDbConnected
          ? "Healthy"
          : isHealthy
            ? "DB Pending"
            : "Offline",
      tone:
        isHealthy && isDbConnected
          ? "emerald"
          : isHealthy
            ? "amber"
            : "rose",
      icon: Database,
    },
    {
      name: "Email Ingestion",
      detail: "Gmail OAuth2 / IMAP encrypted sync",
      statusText: "Standby · Phase 2",
      tone: "slate",
      icon: Mail,
    },
    {
      name: "Active LLM Routing",
      detail: "OpenRouter · Structured extraction & scoring",
      statusText: "Configured",
      tone: "sky",
      icon: Cpu,
    },
  ] as const;

  const badgeStyles: Record<string, string> = {
    emerald:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    rose: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
    sky: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20",
    slate: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15",
  };

  return (
    <aside className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div>
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">
              System &amp; Integration Status
            </h2>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            Infrastructure
          </span>
        </div>

        <div className="divide-y divide-slate-100 px-5">
          {integrations.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.name}
                className="flex items-start justify-between gap-3 py-4"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/70 bg-slate-50 text-slate-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {item.detail}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeStyles[item.tone]}`}
                >
                  {item.statusText}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-slate-50/60 p-5">
        <p className="text-xs font-medium text-slate-700">Quick Actions</p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Prepare candidate baseline and job ingestion feeds.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <button
            type="button"
            onClick={() =>
              setActionNotice(
                "Job Source connector (Gmail OAuth2 / RSS / API) is scheduled for Phase 2 ingestion."
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Job Source
          </button>

          <button
            type="button"
            onClick={() =>
              setActionNotice(
                "Candidate CV & pgvector skill parsing endpoint will be enabled in Phase 3."
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload CV
          </button>
        </div>

        {actionNotice && (
          <div className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
            <span>{actionNotice}</span>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="shrink-0 font-medium text-slate-400 hover:text-slate-700"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
