"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Briefcase,
  ChevronRight,
  Filter,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  fetchDiscoveredJobs,
  parseSingleJobUrl,
  triggerSyncAll,
  type DiscoveredJobItem,
  type JobSourceItem,
} from "@/lib/api";
import { formatRelativePosted } from "@/lib/date";
import { useReadState } from "@/hooks/useReadState";
import { JobCard } from "@/components/JobCard";

interface DiscoveredJobsProps {
  sources: JobSourceItem[];
  onDataMutated?: () => void;
  tenantId?: string;
  userId?: string;
}

const JOB_TYPE_OPTIONS = [
  { value: "all", label: "All Types" },
  { value: "remote", label: "Remote" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "Onsite" },
] as const;

const PAGE_LIMIT = 15;

const JOB_TYPE_BADGE_STYLES: Record<string, string> = {
  remote: "bg-emerald-50 text-emerald-700",
  hybrid: "bg-sky-50 text-sky-700",
  onsite: "bg-slate-100 text-slate-600",
};

function formatDiscoveryDate(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface JobListRowProps {
  job: DiscoveredJobItem;
  isSelected: boolean;
  isUnread?: boolean;
  onSelect: (job: DiscoveredJobItem) => void;
}

/**
 * Baris ringkas reusable untuk daftar Discovered Jobs.
 * Menggunakan <button> native agar aksesibilitas keyboard (Enter/Space/Tab) rapi.
 */
function JobListRow({ job, isSelected, onSelect, isUnread }: JobListRowProps) {
  const locationText = [job.location, job.country_code]
    .filter(Boolean)
    .join(", ");
  const postedMeta = formatRelativePosted(
              job.posted_at ?? job.normalized_data?.posted_at,
              job.email_received_at ?? job.normalized_data?.email_received_at,
              job.discovered_at
            );
  const metaPrefix = [job.company, locationText]
    .filter(Boolean)
    .join(" · ");
  const jobTypeCls =
    JOB_TYPE_BADGE_STYLES[job.job_type] ?? JOB_TYPE_BADGE_STYLES.onsite;

  return (
    <button
      type="button"
      onClick={() => onSelect(job)}
      aria-pressed={isSelected}
      className={`group flex w-full flex-col justify-between gap-2 px-5 py-3.5 text-left transition-colors sm:flex-row sm:items-center ${
        isSelected ? "bg-slate-50" : isUnread ? "bg-sky-50/30" : ""
      }`}
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-slate-700">
            {job.provider || "direct"}
          </span>
          <span
            className={`rounded px-1.5 py-0.5 font-medium capitalize ${jobTypeCls}`}
          >
            {job.job_type}
          </span>
          {job.salary && (
            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">
              {job.salary}
            </span>
          )}
          {job.enrichment_status === "ENRICHED" && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
              Detail lengkap
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isUnread && (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-sky-500"
              title="Lowongan baru belum dibuka"
              aria-label="Belum dibaca"
            />
          )}
          <p
            className={`truncate text-xs ${
              isUnread ? "font-bold text-slate-900" : "font-semibold text-slate-700"
            }`}
          >
            {job.title}
          </p>
        </div>
        <p className="truncate text-xs text-slate-500">
          {metaPrefix}
          {metaPrefix ? " · " : ""}
          <span
            title={postedMeta.tooltip}
            className="cursor-help whitespace-nowrap"
          >
            {postedMeta.label}
            {postedMeta.isEstimated && (
              <span className="ml-1 text-[10px] text-slate-400">(est.)</span>
            )}
          </span>
        </p>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition group-hover:border-slate-300 group-hover:bg-slate-100 sm:self-center">
        Lihat Detail
        <ChevronRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />
      </span>
    </button>
  );
}

export function DiscoveredJobs({ sources, onDataMutated, tenantId, userId }: DiscoveredJobsProps) {
  // Filter & Search States
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedSource, setSelectedSource] = useState("all");
  const [selectedJobType, setSelectedJobType] = useState("all");

  // Pagination & Infinite Scroll States
  const [jobs, setJobs] = useState<DiscoveredJobItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  // Read State Hooks
  const { isUnread, markAsRead, markManyAsRead, unreadCount } = useReadState({
    scope: "jobs",
    tenantId,
    userId,
  });
  const visibleUnreadCount = unreadCount(jobs.map((j) => j.id));

  // Selected Job Detail Modal State
  const [selectedJob, setSelectedJob] = useState<DiscoveredJobItem | null>(null);

  // Quick Import & Sync States
  const [urlInput, setUrlInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Debounce keyword input (350ms)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset & muat ulang halaman pertama setiap kali filter/keyword berubah
  const loadFirstPage = useCallback(
    async (signal?: AbortSignal) => {
      setInitialLoading(true);
      try {
        const res = await fetchDiscoveredJobs(
          {
            q: debouncedQuery,
            job_source: selectedSource,
            job_type: selectedJobType,
            limit: PAGE_LIMIT,
            offset: 0,
          },
          signal
        );
        setJobs(res.items);
        setOffset(res.next_offset);
        setHasMore(res.has_more);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== "AbortError") {
          // Error sesi 401 ditangani otomatis oleh apiFetch
        }
      } finally {
        if (!signal?.aborted) {
          setInitialLoading(false);
        }
      }
    },
    [debouncedQuery, selectedSource, selectedJobType]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadFirstPage(controller.signal);
    return () => controller.abort();
  }, [loadFirstPage]);

  // Muat halaman berikutnya secara halus saat sentinel mendekati viewport
  const loadNextPage = useCallback(async () => {
    if (loadingMore || initialLoading || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchDiscoveredJobs({
        q: debouncedQuery,
        job_source: selectedSource,
        job_type: selectedJobType,
        limit: PAGE_LIMIT,
        offset,
      });
      setJobs((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const uniqueNew = res.items.filter((item) => !existingIds.has(item.id));
        return [...prev, ...uniqueNew];
      });
      setOffset(res.next_offset);
      setHasMore(res.has_more);
    } finally {
      setLoadingMore(false);
    }
  }, [
    loadingMore,
    initialLoading,
    hasMore,
    debouncedQuery,
    selectedSource,
    selectedJobType,
    offset,
  ]);

  // IntersectionObserver dengan rootMargin 240px untuk pre-fetch sebelum menyentuh bawah
  useEffect(() => {
    const target = sentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loadingMore && !initialLoading) {
          void loadNextPage();
        }
      },
      { root: null, rootMargin: "240px", threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, loadingMore, initialLoading, loadNextPage]);

  const handleCloseModal = useCallback(() => {
    setSelectedJob(null);
  }, []);

  async function handleImportUrl(e: React.FormEvent) {
    e.preventDefault();
    const targetUrl = urlInput.trim();
    if (!targetUrl) return;

    setImporting(true);
    setNotice(null);
    try {
      const res = await parseSingleJobUrl(targetUrl);
      setUrlInput("");
      setNotice(
        res.status === "duplicate"
          ? `Lowongan sudah tercatat: ${res.title} (${res.company})`
          : `Berhasil diserap: ${res.title} — ${res.company}`
      );
      await loadFirstPage();
      onDataMutated?.();
    } catch (err: unknown) {
      setNotice(
        err instanceof Error ? err.message : "Gagal mengekstrak URL lowongan"
      );
    } finally {
      setImporting(false);
    }
  }

  async function handleSyncAll() {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await triggerSyncAll();
      setNotice(
        `Sync selesai (${res.sources_processed} sumber): +${res.new_jobs_discovered} lowongan baru, ${res.duplicates_skipped} duplikat dilewati.`
      );
      await loadFirstPage();
      onDataMutated?.();
    } catch (err: unknown) {
      setNotice(
        err instanceof Error ? err.message : "Gagal menjalankan sinkronisasi"
      );
    } finally {
      setSyncing(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Discovered Job Listings
          </h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {jobs.length}
            {hasMore ? "+" : ""}
          </span>
          {visibleUnreadCount > 0 && (
            <button
              type="button"
              onClick={() => markManyAsRead(jobs.map((j) => j.id))}
              className="rounded-md px-2 py-0.5 text-[11px] font-medium text-sky-600 transition hover:bg-sky-50 hover:text-sky-700"
            >
              Tandai dibaca ({visibleUnreadCount})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleSyncAll}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          {syncing ? "Syncing..." : "Sync All Sources"}
        </button>
      </div>

      {/* Bar Filter: Keyword (Matching First), Job Source, dan Job Type */}
      <div className="space-y-3 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          {/* Keyword Search */}
          <div className="relative sm:col-span-7">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari keyword (matching title diutamakan)..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Hapus kata kunci"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Job Source */}
          <div className="relative sm:col-span-5">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              aria-label="Filter Job Source"
              className="w-full truncate rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-8 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
            >
              <option value="all">All Job Sources</option>
              {sources.map((src) => (
                <option key={src.id} value={src.id}>
                  {src.provider.toUpperCase()} — {src.source_name}
                </option>
              ))}
              <option value="manual">Manual URL Import</option>
            </select>
          </div>
        </div>

        {/* Filter Job Type Pills & Info Sorting */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {JOB_TYPE_OPTIONS.map((opt) => {
              const active = selectedJobType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedJobType(opt.value)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="text-[11px] text-slate-400">
            Sorted by:{" "}
            {debouncedQuery
              ? "Keyword match → Discovery date"
              : "Discovery date (newest)"}
          </span>
        </div>

        {/* Quick Import Single URL */}
        <form
          onSubmit={handleImportUrl}
          className="flex flex-col gap-2 pt-1 sm:flex-row"
        >
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Import tautan lowongan tunggal (LinkedIn, Greenhouse, Lever)..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={importing}
            className="shrink-0 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {importing ? "Extracting..." : "Import URL"}
          </button>
        </form>

        {notice && (
          <p className="text-[11px] font-medium text-slate-700">{notice}</p>
        )}
      </div>

      {/* Daftar Lowongan */}
      {initialLoading ? (
        <div className="divide-y divide-slate-100">
          {[1, 2, 3].map((n) => (
            <div key={n} className="px-5 py-3.5">
              <div className="h-14 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-xs font-medium text-slate-700">
            Tidak ada lowongan yang sesuai filter
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Coba ubah kata kunci, sumber lowongan, atau klik Sync All Sources.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {jobs.map((job) => (
            <JobListRow
              key={job.id}
              job={job}
              isSelected={selectedJob?.id === job.id}
              isUnread={isUnread(job.id)}
              onSelect={(selected) => {
                markAsRead(selected.id);
                setSelectedJob(selected);
              }}
            />
          ))}

          {/* Sentinel Infinite Scroll */}
          <div ref={sentinelRef} className="px-5 py-4 text-center">
            {loadingMore ? (
              <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Memuat {PAGE_LIMIT} lowongan berikutnya...
              </span>
            ) : !hasMore ? (
              <span className="text-[11px] text-slate-400">
                Semua lowongan telah ditampilkan ({jobs.length} total)
              </span>
            ) : null}
          </div>
        </div>
      )}

      {/* Modal Detail JobCard */}
      {selectedJob && <JobCard job={selectedJob} onBack={handleCloseModal} />}
    </section>
  );
}