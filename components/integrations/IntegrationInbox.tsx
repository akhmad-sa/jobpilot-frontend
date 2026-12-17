"use client";

import { useEffect, useState } from "react";
import { updateSourceRules, type JobSourceItem } from "@/lib/api";
import { InboxConsentModal } from "../InboxConsentModal";

interface IntegrationInboxProps {
  consentOpen: boolean;
  editingSource?: JobSourceItem | null;
  onCloseConsent: () => void;
  onImapApproved: () => void;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onCancelEdit: () => void;
}

export function IntegrationInbox({
  consentOpen,
  editingSource,
  onCloseConsent,
  onImapApproved,
  onSuccess,
  onError,
  onCancelEdit,
}: IntegrationInboxProps) {
  const [editLabels, setEditLabels] = useState("");
  const [editKeywords, setEditKeywords] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingSource) {
      setEditLabels((editingSource.watch_labels || []).join(", "));
      setEditKeywords((editingSource.include_keywords || []).join(", "));
    }
  }, [editingSource]);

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
      onSuccess(`Aturan filter ${editingSource.source_name} diperbarui.`);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : "Gagal menyimpan filter");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {editingSource && (
        <form
          onSubmit={handleSaveRules}
          className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3"
        >
          <p className="truncate text-[11px] font-semibold text-slate-800">
            Filter Inbox: {editingSource.source_name}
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
              onClick={onCancelEdit}
              className="rounded-md px-2.5 py-1 text-[11px] text-slate-500 hover:text-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-slate-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? "Menyimpan..." : "Simpan Filter"}
            </button>
          </div>
        </form>
      )}

      <InboxConsentModal
        open={consentOpen}
        onClose={onCloseConsent}
        onImapApproved={onImapApproved}
      />
    </>
  );
}