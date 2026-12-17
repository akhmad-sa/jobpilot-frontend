"use client";

import { useEffect, useState } from "react";
import {
  registerDirectorySource,
  updateSourceRules,
  type JobSourceItem,
} from "@/lib/api";

const LOCATION_PRESETS = [
  "Indonesia",
  "Finland",
  "Germany",
  "Estonia",
  "New Zealand",
];

interface IntegrationDirectoryProps {
  mode: "create" | "edit";
  initialSource?: JobSourceItem | null;
  isInboxConnected: boolean;
  onSuccess: (message: string) => void;
  onError: (message: string) => void;
  onCancel: () => void;
  onSwitchToInbox: () => void;
}

export function IntegrationDirectory({
  mode,
  initialSource,
  isInboxConnected,
  onSuccess,
  onError,
  onCancel,
  onSwitchToInbox,
}: IntegrationDirectoryProps) {
  const [provider, setProvider] = useState("linkedin");
  const [customFeedUrl, setCustomFeedUrl] = useState("");
  const [location, setLocation] = useState("Indonesia");
  const [keywordsInput, setKeywordsInput] = useState("python, ai, backend");
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (mode === "edit" && initialSource) {
      setProvider(initialSource.provider || "arbeitnow");
      setLocation(initialSource.location || "");
      setKeywordsInput((initialSource.include_keywords || []).join(", "));
      setRemoteOnly(Boolean(initialSource.remote_only));
      setCustomFeedUrl(initialSource.feed_url || "");
    } else {
      setProvider("linkedin");
      setLocation("Indonesia");
      setKeywordsInput("python, ai, backend");
      setRemoteOnly(false);
      setCustomFeedUrl("");
    }
  }, [mode, initialSource]);

  function handleProviderChange(val: string) {
    setProvider(val);
    if (val === "linkedin") setLocation("Indonesia");
    else if (val === "arbeitnow") setLocation("Germany");
    else if (val === "workinfinland") setLocation("Finland");
    else setLocation("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const kwList = keywordsInput
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);

      if (mode === "create") {
        const res = await registerDirectorySource({
          provider,
          feed_url: provider === "custom_rss" ? customFeedUrl.trim() : undefined,
          include_keywords: kwList,
          remote_only: remoteOnly,
          location: location.trim(),
        });
        onSuccess(`Sumber ditambahkan: ${res.source_name}`);
      } else if (initialSource) {
        await updateSourceRules(initialSource.id, {
          watch_labels: initialSource.watch_labels || [],
          include_keywords: kwList,
          exclude_keywords: initialSource.exclude_keywords || [],
          location: location.trim(),
        });
        onSuccess(`Filter & lokasi ${initialSource.source_name} diperbarui.`);
      }
    } catch (err: unknown) {
      onError(
        err instanceof Error
          ? err.message
          : mode === "create"
          ? "Gagal menambahkan sumber"
          : "Gagal menyimpan filter"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 space-y-2.5 rounded-lg border border-slate-200 bg-white p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-semibold text-slate-800">
          {mode === "create"
            ? "Tambah Job Directory"
            : `Filter: ${initialSource?.source_name ?? ""}`}
        </span>
        {mode === "create" && (
          <button
            type="button"
            onClick={onSwitchToInbox}
            className="shrink-0 text-[11px] font-medium text-indigo-600 hover:underline"
          >
            {isInboxConnected ? "+ Tambah Akun Inbox" : "Pakai Email (Opt-In)"}
          </button>
        )}
      </div>

      {mode === "create" && (
        <select
          value={provider}
          onChange={(e) => handleProviderChange(e.target.value)}
          className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
        >
          <option value="linkedin">LinkedIn Public Jobs (Guest Search)</option>
          <option value="arbeitnow">Arbeitnow (Germany & EU)</option>
          <option value="workinfinland">Work in Finland</option>
          <option value="weworkremotely">We Work Remotely (RSS)</option>
          <option value="custom_rss">Custom RSS Feed URL</option>
        </select>
      )}

      <div>
        <label className="block text-[11px] font-medium text-slate-700">
          Target Lokasi (opsional)
        </label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Contoh: Indonesia, Surabaya, Germany, atau kosongkan"
          className="mt-1 w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-xs"
        />
        <div className="mt-1.5 flex flex-wrap gap-1">
          {LOCATION_PRESETS.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocation(loc)}
              className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100"
            >
              {loc}
            </button>
          ))}
        </div>
      </div>

      {mode === "create" && provider === "custom_rss" && (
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

      {mode === "create" && (
        <label className="flex items-center gap-2 text-[11px] text-slate-600">
          <input
            type="checkbox"
            checked={remoteOnly}
            onChange={(e) => setRemoteOnly(e.target.checked)}
            className="rounded border-slate-300"
          />
          Hanya lowongan Remote
        </label>
      )}

      <div className="flex justify-end gap-1.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-2.5 py-1 text-[11px] text-slate-500 hover:text-slate-800"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-slate-900 px-3 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {submitting
            ? "Menyimpan..."
            : mode === "create"
            ? "Simpan Sumber"
            : "Simpan Filter"}
        </button>
      </div>
    </form>
  );
}