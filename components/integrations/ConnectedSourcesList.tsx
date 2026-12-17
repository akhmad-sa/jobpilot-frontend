"use client";

import {
  Globe,
  Mail,
  MapPin,
  RefreshCw,
  Settings2,
  Trash2,
} from "lucide-react";
import type { JobSourceItem } from "@/lib/api";

interface ConnectedSourcesListProps {
  sources: JobSourceItem[];
  disabled?: boolean;
  onRefresh: () => void;
  onEdit: (source: JobSourceItem) => void;
  onDelete: (source: JobSourceItem) => void;
}

export function ConnectedSourcesList({
  sources,
  disabled = false,
  onRefresh,
  onEdit,
  onDelete,
}: ConnectedSourcesListProps) {
  if (sources.length === 0) return null;

  return (
    <div className="border-t border-slate-100 px-5 py-3.5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Connected Sources ({sources.length})
        </p>
        <button
          type="button"
          onClick={onRefresh}
          disabled={disabled}
          className="text-slate-400 hover:text-slate-700 disabled:opacity-50"
          title="Refresh sources"
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      </div>

      <div className="mt-2.5 space-y-2">
        {sources.map((src) => {
          const isEmail =
            src.source_type === "gmail" || src.source_type === "imap";
          const Icon = isEmail ? Mail : Globe;
          const keywordsPreview =
            (src.include_keywords || []).slice(0, 3).join(", ") ||
            "all keywords";

          return (
            <div
              key={src.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Icon className="h-3 w-3 shrink-0 text-slate-500" />
                  <p className="truncate text-xs font-medium text-slate-800">
                    {src.source_name}
                  </p>
                </div>

                <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-slate-500">
                  <span>{src.provider}</span>
                  {src.location && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-white px-1 py-0 text-slate-600 ring-1 ring-slate-200">
                      <MapPin className="h-2.5 w-2.5 text-slate-400" />
                      {src.location}
                    </span>
                  )}
                  <span className="truncate">· {keywordsPreview}</span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => onEdit(src)}
                  disabled={disabled}
                  className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-50"
                  title="Atur Filter / Lokasi / Labels"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(src)}
                  disabled={disabled}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  title="Hapus sumber"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}