"use client";

import { useState } from "react";
import { Lock, Mail, ShieldCheck, X } from "lucide-react";
import { submitInboxConsent } from "@/lib/api";

interface InboxConsentModalProps {
  open: boolean;
  onClose: () => void;
  onImapApproved: () => void;
}

export function InboxConsentModal({
  open,
  onClose,
  onImapApproved,
}: InboxConsentModalProps) {
  const [channel, setChannel] = useState<"gmail" | "imap">("gmail");
  const [agreeReadonly, setAgreeReadonly] = useState(false);
  const [agreeEncryption, setAgreeEncryption] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!agreeReadonly || !agreeEncryption) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await submitInboxConsent({
        channel,
        accepted_readonly_scope: agreeReadonly,
        accepted_token_encryption: agreeEncryption,
      });

      if (channel === "gmail" && res.redirect_url) {
        window.location.href = res.redirect_url;
        return;
      }

      onClose();
      onImapApproved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal mencatat persetujuan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Persetujuan Sinkronisasi Kotak Masuk (Opsional)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-slate-600">
            Secara bawaan, JobPilot menarik lowongan dari <strong>Job Directory & RSS</strong> tanpa
            mengakses email Anda. Aktifkan fitur opsional ini hanya jika Anda ingin menyerap{" "}
            <em>job alert</em> dari kotak masuk secara otomatis.
          </p>

          {/* Pilih Kanal */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setChannel("gmail")}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                channel === "gmail"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Gmail OAuth2
            </button>
            <button
              type="button"
              onClick={() => setChannel("imap")}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                channel === "imap"
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              IMAP Server
            </button>
          </div>

          {/* Checklist Persetujuan Eksplisit */}
          <div className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={agreeReadonly}
                onChange={(e) => setAgreeReadonly(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                <strong>Akses Hanya-Baca (Read-Only):</strong> JobPilot hanya memindai email pada
                label/kata kunci lowongan yang saya tentukan dan tidak pernah mengirim atau menghapus
                email.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={agreeEncryption}
                onChange={(e) => setAgreeEncryption(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                <strong>Enkripsi & Pencabutan Akses:</strong> Saya memahami token akses dienkripsi
                dengan kunci Fernet 32-byte, dicatat pada log audit, dan dapat saya putuskan kapan
                saja.
              </span>
            </label>
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!agreeReadonly || !agreeEncryption || submitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting
                ? "Memproses..."
                : channel === "gmail"
                ? "Setuju & Lanjut ke Google"
                : "Setuju & Konfigurasi IMAP"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}