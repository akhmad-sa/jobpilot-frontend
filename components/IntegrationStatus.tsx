"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Cpu,
  Database,
  Globe,
  Mail,
  Plus,
  RefreshCw,
  Server,
  Settings2,
  Upload,
} from "lucide-react";
import {
  fetchJobSources,
  registerDirectorySource,
  updateSourceRules,
  type BackendHealth,
  type JobSourceItem,
} from "@/lib/api";
import { InboxConsentModal } from "./InboxConsentModal";

interface IntegrationStatusProps {
  health: BackendHealth;
  onSourcesChanged?: () => void;
}

export function IntegrationStatus({
  health,
  onSourcesChanged,
}: IntegrationStatusProps) {
  const [sources, setSources] = useState<JobSourceItem[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const [provider, setProvider] = useState("arbeitnow");
  const [customFeedUrl, setCustomFeedUrl] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("python, ai, backend");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [editingSource, setEditingSource] = useState<JobSourceItem | null>(null);
  const [editKeywords, setEditKeywords] = useState("");
  const [editLabels, setEditLabels] = useState("");
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [location, setLocation] = useState("Indonesia");

  const connectedInboxes = sources.filter(
    (s) => s.is_active && (s.source_type === "gmail" || s.source_type === "imap")
  );
  const isInboxConnected = connectedInboxes.length > 0;

  const loadSources = useCallback(async () => {
    try {
      const data = await fetchJobSources();
      setSources(data);
    } catch {
      // Penanganan sesi 401 ditangani otomatis oleh apiFetch
    }
  }, []);

  useEffect(() => {
    void loadSources();
  }, [loadSources]);

  const isHealthy = health.status === "healthy";
  const isDbConnected = health.database === "connected";
  const activeCount = sources.filter((s) => s.is_active).length;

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
      tone: isHealthy && isDbConnected ? "emerald" : isHealthy ? "amber" : "rose",
      icon: Database,
    },
    {
      name: "Job & Email Ingestion",
      detail: "Job Directories (Default) · Inbox Opt-In",
      statusText: activeCount > 0 ? `${activeCount} Active` : "No Sources",
      tone: activeCount > 0 ? "emerald" : "amber",
      icon: Mail,
    },
    {
      name: "Active LLM Routing",
      detail: "OpenRouter · Structured extraction & scoring",
      statusText: "Phase 3 Ready",
      tone: "sky",
      icon: Cpu,
    },
  ] as const;

  const badgeStyles: Record<string, string> = {
    emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
    rose: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
    sky: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20",
    slate: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15",
  };

  async function handleAddDirectory(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setActionNotice(null);
    try {
      const kwList = keywordsInput
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      const res = await registerDirectorySource({
        provider,
        feed_url: provider === "custom_rss" ? customFeedUrl.trim() : undefined,
        include_keywords: kwList,
        remote_only: remoteOnly,
        location: location.trim(),
      });
      setActionNotice(`Sumber ditambahkan: ${res.source_name}`);
      setShowAddForm(false);
      await loadSources();
      onSourcesChanged?.();
    } catch (err: unknown) {
      setActionNotice(
        err instanceof Error ? err.message : "Gagal menambahkan sumber"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function openRuleEditor(src: JobSourceItem) {
    setEditingSource(src);
    setShowAddForm(false);
    setEditKeywords((src.include_keywords || []).join(", "));
    setEditLabels((src.watch_labels || []).join(", "));
  }

  async function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSource) return;
    setSubmitting(true);
    try {
      await updateSourceRules(editingSource.id, {
        watch_labels: editLabels
          .split(",")
          .map((l) => l.trim())
          .filter(Boolean),
        include_keywords: editKeywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        exclude_keywords: editingSource.exclude_keywords || [],
      });
      setActionNotice(`Aturan filter ${editingSource.source_name} diperbarui.`);
      setEditingSource(null);
      await loadSources();
      onSourcesChanged?.();
    } catch (err: unknown) {
      setActionNotice(
        err instanceof Error ? err.message : "Gagal menyimpan filter"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <aside className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white shadow-sm">
        <div>
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                System & Integration Status
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Phase 2
            </span>
          </div>

          <div className="divide-y divide-slate-100 px-5">
            {integrations.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="flex items-start justify-between gap-3 py-3.5"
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

          {/* Daftar Sumber Terkoneksi */}
          {sources.length > 0 && (
            <div className="border-t border-slate-100 px-5 py-3.5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Connected Sources ({sources.length})
                </p>
                <button
                  type="button"
                  onClick={() => void loadSources()}
                  className="text-slate-400 hover:text-slate-700"
                  title="Refresh sources"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              </div>
              <div className="mt-2.5 space-y-2">
                {sources.map((src) => (
                  <div
                    key={src.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Globe className="h-3 w-3 shrink-0 text-slate-500" />
                        <p className="truncate text-xs font-medium text-slate-800">
                          {src.source_name}
                        </p>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-slate-500">
                        {src.provider} ·{" "}
                        {(src.include_keywords || []).slice(0, 3).join(", ") ||
                          "all keywords"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openRuleEditor(src)}
                      className="shrink-0 rounded p-1 text-slate-500 hover:bg-white hover:text-slate-900"
                      title="Atur Keywords / Labels"
                    >
                      <Settings2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions & Forms */}
        <div className="border-t border-slate-200/80 bg-slate-50/60 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-700">Quick Actions</p>
            {isInboxConnected ? (
              <button
                type="button"
                onClick={() => setShowConsentModal(true)}
                title="Klik untuk menambah akun inbox lainnya"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 transition hover:bg-emerald-100"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Inbox Terhubung ({connectedInboxes.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowConsentModal(true)}
                className="text-[11px] font-medium text-indigo-600 hover:underline"
              >
                + Hubungkan Inbox
              </button>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Hubungkan direktori lowongan atau kotak masuk email opsional.
          </p>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm((v) => !v);
                setEditingSource(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Job Source
            </button>

            <button
              type="button"
              onClick={() =>
                setActionNotice(
                  "Candidate CV & pgvector skill parsing endpoint akan aktif pada Fase 3."
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload CV
            </button>
          </div>

          {/* Form Tambah Job Directory (Default) */}
          {showAddForm && (
            <form
              onSubmit={handleAddDirectory}
              className="mt-3 space-y-2.5 rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-800">
                  Tambah Job Directory
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setShowConsentModal(true);
                  }}
                  className="text-[11px] font-medium text-indigo-600 hover:underline"
                >
                  {isInboxConnected ? "+ Tambah Akun Inbox" : "Pakai Email (Opt-In)"}
                </button>
              </div>

              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="linkedin">LinkedIn Public Jobs (Guest Search)</option>
                <option value="arbeitnow">Arbeitnow (Germany & EU)</option>
                <option value="workinfinland">Work in Finland </option>
                <option value="weworkremotely">We Work Remotely (RSS)</option>
                <option value="custom_rss">Custom RSS Feed URL</option>
              </select>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Target Lokasi (opsional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Indonesia, Finland, Germany, atau kosongkan"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {["Indonesia", "Finland", "Germany", "Estonia", "New Zealand"].map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100"
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              {provider === "custom_rss" && (
                <input
                  type="url"
                  required
                  value={customFeedUrl}
                  onChange={(e) => setCustomFeedUrl(e.target.value)}
                  placeholder="https://example.com/jobs.rss"
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
                />
              )}

              <input
                type="text"
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                placeholder="Keywords: python, ai, backend"
                className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
              />

              <label className="flex items-center gap-2 text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => setRemoteOnly(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Hanya lowongan Remote
              </label>

              <div className="flex justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-md px-2.5 py-1 text-[11px] text-slate-500 hover:text-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-slate-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? "Menyimpan..." : "Simpan Sumber"}
                </button>
              </div>
            </form>
          )}

          {/* Editor Filter Keywords / Labels */}
          {editingSource && (
            <form
              onSubmit={handleSaveRules}
              className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3"
            >
              <p className="truncate text-[11px] font-semibold text-slate-800">
                Filter: {editingSource.source_name}
              </p>
              {editingSource.source_type === "gmail" && (
                <input
                  type="text"
                  value={editLabels}
                  onChange={(e) => setEditLabels(e.target.value)}
                  placeholder="Gmail Labels: Overseas Job, AI remote job"
                  className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
                />
              )}
              <input
                type="text"
                value={editKeywords}
                onChange={(e) => setEditKeywords(e.target.value)}
                placeholder="Include keywords: python, ai, backend"
                className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditingSource(null)}
                  className="rounded-md px-2.5 py-1 text-[11px] text-slate-500"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-md bg-slate-900 px-3 py-1 text-[11px] font-medium text-white disabled:opacity-50"
                >
                  Simpan Filter
                </button>
              </div>
            </form>
          )}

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

      <InboxConsentModal
        open={showConsentModal}
        onClose={() => setShowConsentModal(false)}
        onImapApproved={() =>
          setActionNotice(
            "Persetujuan IMAP tercatat di audit log. Silakan lengkapi kredensial server IMAP."
          )
        }
      />
    </>
  );
}