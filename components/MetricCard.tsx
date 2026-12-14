import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, Minus } from "lucide-react";

export interface MetricCardProps {
  label: string;
  value: string;
  trend: string;
  trendTone?: "positive" | "warning" | "neutral";
  subtitle: string;
  icon: LucideIcon;
}

export function MetricCard({
  label,
  value,
  trend,
  trendTone = "neutral",
  subtitle,
  icon: Icon,
}: MetricCardProps) {
  const toneClasses = {
    positive:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    warning: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    neutral: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/10",
  }[trendTone];

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition-all hover:border-slate-300/90">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-slate-500">
          {label}
        </p>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200/70 bg-slate-50 text-slate-600">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="text-2xl font-semibold tracking-tight text-slate-900">
          {value}
        </p>
        <span
          className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${toneClasses}`}
        >
          {trendTone === "positive" ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <Minus className="h-3 w-3" />
          )}
          {trend}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}
