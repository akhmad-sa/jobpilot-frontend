"use client";

import { useState } from "react";
import { Briefcase, ExternalLink, Link2, RefreshCw } from "lucide-react";
import { type DiscoveredJobItem, parseSingleJobUrl, triggerSyncAll } from "@/lib/api";

interface DiscoveredJobsProps {
  jobs: DiscoveredJobItem[];
  loading: boolean;
  onRefresh: () => void;
}

export function DiscoveredJobs({ jobs, loading, onRefresh }: DiscoveredJobsProps) {
  const [urlInput, setUrlInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleImportUrl(e: React.FormEvent) {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setImporting(true);
    setNotice(null);
    try {
      const res = await parseSingleJobUrl(urlInput.trim());
      setUrlInput("");
      setNotice(
        res.status === "duplicate"
          ? `Lowongan sudah tercatat: ${res.title} (${res.company})`
          : `Berhasil diserap: ${res.title} — ${res.company}`
      );
      onRefresh();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : "Gagal mengekstrak URL lowongan");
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
      onRefresh();
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : "Gagal menjalankan sinkronisasi");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Discovered Job Listings</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {jobs.length}
          </span>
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

      {/* Bar Import URL Manual */}
      <div className="border-b border-slate-100 bg-slate-50/50 px-5 py-3">
        <form onSubmit={handleImportUrl} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Tempel tautan lowongan (LinkedIn, Greenhouse, Lever, halaman karir)..."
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

        {notice && <p className="mt-2 text-[11px] font-medium text-slate-700">{notice}</p>}
      </div>

      {/* Daftar Lowongan */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Memuat daftar lowongan...</div>
      ) : jobs.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-xs font-medium text-slate-700">Belum ada lowongan terserap</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Tambahkan Job Directory / Gmail di panel kanan atau klik Sync All Sources.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-col justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {job.provider || "direct"}
                  </span>
                  {job.is_remote && (
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                      Remote
                    </span>
                  )}
                  {job.country_code && (
                    <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                      {job.country_code}
                    </span>
                  )}
                  {job.user_labels?.map((lbl) => (
                    <span
                      key={lbl}
                      className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>

                <p className="truncate text-xs font-semibold text-slate-900">{job.title}</p>
                <p className="truncate text-[11px] text-slate-500">
                  {job.company} {job.location ? `· ${job.location}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-medium text-slate-700">
                  {job.status}
                </span>
                {job.source_url && (
                  <a
                    href={job.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Buka
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}