"use client";

import { useCallback, useEffect, useState } from "react";
import { Database, Mail, Server } from "lucide-react";
import {
  deleteJobSource,
  fetchJobSources,
  type BackendHealth,
  type JobSourceItem,
} from "@/lib/api";
import { ActionPanels, type ActivePanel } from "./integrations/ActionPanels";
import { ConnectedSourcesList } from "./integrations/ConnectedSourcesList";
import { MockLlmStatusRow } from "./integrations/MockElements";

interface IntegrationStatusProps {
  health: BackendHealth;
  onSourcesChanged?: () => void;
}

const BADGE_STYLES: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
};

export function IntegrationStatus({
  health,
  onSourcesChanged,
}: IntegrationStatusProps) {
  const [sources, setSources] = useState<JobSourceItem[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>({ type: "none" });
  const [deleting, setDeleting] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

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

  const handleSuccess = useCallback(
    async (message: string) => {
      setActionNotice(message);
      setActivePanel({ type: "none" });
      await loadSources();
      onSourcesChanged?.();
    },
    [loadSources, onSourcesChanged]
  );

  function handleEditSource(src: JobSourceItem) {
    setActionNotice(null);
    if (src.source_type === "gmail" || src.source_type === "imap") {
      setActivePanel({ type: "edit-inbox", source: src });
    } else {
      setActivePanel({ type: "edit-directory", source: src });
    }
  }

  async function handleDeleteSource(src: JobSourceItem) {
    if (!confirm(`Hapus sumber "${src.source_name}"?`)) return;
    setDeleting(true);
    setActionNotice(null);
    try {
      await deleteJobSource(src.id);
      if (
        (activePanel.type === "edit-directory" ||
          activePanel.type === "edit-inbox") &&
        activePanel.source.id === src.id
      ) {
        setActivePanel({ type: "none" });
      }
      setActionNotice(`Sumber "${src.source_name}" berhasil dihapus.`);
      await loadSources();
      onSourcesChanged?.();
    } catch (err: unknown) {
      setActionNotice(
        err instanceof Error ? err.message : "Gagal menghapus sumber"
      );
    } finally {
      setDeleting(false);
    }
  }

  const connectedInboxes = sources.filter(
    (s) => s.is_active && (s.source_type === "gmail" || s.source_type === "imap")
  );
  const activeCount = sources.filter((s) => s.is_active).length;
  const isHealthy = health.status === "healthy";
  const isDbConnected = health.database === "connected";

  const liveStatuses = [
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
  ] as const;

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
            Phase 2
          </span>
        </div>

        <div className="divide-y divide-slate-100 px-5">
          {liveStatuses.map((item) => {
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
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${BADGE_STYLES[item.tone]}`}
                >
                  {item.statusText}
                </span>
              </div>
            );
          })}

          {/* Baris mock Fase 3 — tinggal hapus baris ini saat LLM Router aktif */}
          <MockLlmStatusRow />
        </div>

        <ConnectedSourcesList
          sources={sources}
          disabled={deleting}
          onRefresh={() => void loadSources()}
          onEdit={handleEditSource}
          onDelete={(src) => void handleDeleteSource(src)}
        />
      </div>

      <ActionPanels
        activePanel={activePanel}
        connectedInboxCount={connectedInboxes.length}
        actionNotice={actionNotice}
        onChangePanel={setActivePanel}
        onSuccess={(msg) => void handleSuccess(msg)}
        onNotify={setActionNotice}
      />
    </aside>
  );
}