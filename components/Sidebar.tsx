"use client";

import {
  Briefcase,
  Compass,
  FileText,
  Globe2,
  LayoutDashboard,
  Radar,
  Settings,
  X,
} from "lucide-react";
import LogoutButton from "./LogoutButton";
export type NavId =
  | "dashboard"
  | "discovery"
  | "applications"
  | "profile"
  | "countries"
  | "settings";

export interface NavItem {
  id: NavId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "discovery", label: "Job Discovery", icon: Radar, badge: "4" },
  { id: "applications", label: "Applications", icon: Briefcase },
  { id: "profile", label: "Candidate Profile & CV", icon: FileText },
  { id: "countries", label: "Country Intelligence", icon: Globe2 },
  { id: "settings", label: "Settings & LLM", icon: Settings },
];

interface SidebarProps {
  activeNav: NavId;
  onSelectNav: (id: NavId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white px-3 py-5">
      <div>
        <div className="flex items-center justify-between px-3 pb-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-sm">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-slate-900">
                  JobPilot
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  v1.0
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Career Intelligence</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Workspace
          </p>
        </div>

        <nav className="space-y-1" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? "bg-slate-900 font-medium text-white shadow-sm"
                    : "font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? "text-slate-200"
                        : "text-slate-400 group-hover:text-slate-600"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isActive
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700">
            Target Regions
          </span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            Active
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Germany, Finland, Estonia &amp; New Zealand
        </p>
        <div className="mt-2.5 border-t border-slate-200/80 pt-2 text-[11px] text-slate-400">
          Phase 1 Foundation · Personal MVP
        </div>
      </div>
      <LogoutButton className="mt-4 w-full" />
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
