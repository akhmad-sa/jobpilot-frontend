"use client";

import { Menu, RefreshCw, ShieldCheck } from "lucide-react";
import type { BackendHealth } from "@/lib/api";

interface TopbarProps {
  title: string;
  subtitle: string;
  health: BackendHealth;
  isRefreshing: boolean;
  onRefreshHealth: () => void;
  onOpenMobileMenu: () => void;
}

export function Topbar({
  title,
  subtitle,
  health,
  isRefreshing,
  onRefreshHealth,
  onOpenMobileMenu,
}: TopbarProps) {
  const isHealthy = health.status === "healthy";
  const isDbConnected = health.database === "connected";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
              {title}
            </h1>
            <p className="hidden truncate text-xs text-slate-500 sm:block">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="hidden items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
            <span>Personal Workspace</span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 shadow-sm">
            <span className="relative flex h-2 w-2">
              {isHealthy && isDbConnected && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  isHealthy && isDbConnected
                    ? "bg-emerald-500"
                    : isHealthy
                      ? "bg-amber-500"
                      : "bg-rose-500"
                }`}
              />
            </span>
            <span className="text-xs font-medium text-slate-700">
              API: {health.status || "offline"} | DB:{" "}
              {health.database || "disconnected"}
            </span>
            <button
              type="button"
              onClick={onRefreshHealth}
              disabled={isRefreshing}
              title="Refresh backend connection status"
              className="ml-0.5 rounded-full p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              aria-label="Refresh backend connection status"
            >
              <RefreshCw
                className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
