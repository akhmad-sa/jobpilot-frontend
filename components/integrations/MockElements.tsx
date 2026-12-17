"use client";

import { Cpu, Upload } from "lucide-react";

/**
 * [MOCK — FASE 3]
 * Baris status layanan LLM yang masih berupa placeholder.
 * Hapus atau ganti dengan data kesehatan router LLM riil saat Fase 3 aktif.
 */
export function MockLlmStatusRow() {
  return (
    <div className="flex items-start justify-between gap-3 py-3.5">
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500">
          <Cpu className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-slate-900">
            Active LLM Routing
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            OpenRouter · Structured extraction &amp; scoring
          </p>
        </div>
      </div>
      <span className="shrink-0 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700 ring-1 ring-inset ring-sky-600/20">
        Phase 3 Ready
      </span>
    </div>
  );
}

/**
 * [MOCK — FASE 3]
 * Tombol Upload CV sementara.
 * Ganti dengan komponen/modal upload CV riil saat endpoint Fase 3 aktif.
 */
interface MockUploadCvButtonProps {
  onNotify: (message: string) => void;
}

export function MockUploadCvButton({ onNotify }: MockUploadCvButtonProps) {
  return (
    <button
      type="button"
      onClick={() =>
        onNotify(
          "Candidate CV & pgvector skill parsing endpoint akan aktif pada Fase 3."
        )
      }
      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
    >
      <Upload className="h-3.5 w-3.5" />
      Upload CV
    </button>
  );
}