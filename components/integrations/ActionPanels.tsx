"use client";

import { Plus } from "lucide-react";
import type { JobSourceItem } from "@/lib/api";
import { IntegrationDirectory } from "./IntegrationDirectory";
import { IntegrationInbox } from "./IntegrationInbox";
import { MockUploadCvButton } from "./MockElements";

export type ActivePanel =
  | { type: "none" }
  | { type: "add-directory" }
  | { type: "edit-directory"; source: JobSourceItem }
  | { type: "edit-inbox"; source: JobSourceItem }
  | { type: "inbox-consent" };

interface ActionPanelsProps {
  activePanel: ActivePanel;
  connectedInboxCount: number;
  actionNotice: string | null;
  onChangePanel: (panel: ActivePanel) => void;
  onSuccess: (message: string) => void;
  onNotify: (message: string | null) => void;
}

export function ActionPanels({
  activePanel,
  connectedInboxCount,
  actionNotice,
  onChangePanel,
  onSuccess,
  onNotify,
}: ActionPanelsProps) {
  const isInboxConnected = connectedInboxCount > 0;

  return (
    <div className="border-t border-slate-200/80 bg-slate-50/60 p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-700">Quick Actions</p>
        {isInboxConnected ? (
          <button
            type="button"
            onClick={() => onChangePanel({ type: "inbox-consent" })}
            title="Klik untuk menambah akun inbox lainnya"
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 transition hover:bg-emerald-100"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Inbox Terhubung ({connectedInboxCount})
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChangePanel({ type: "inbox-consent" })}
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
          onClick={() =>
            onChangePanel(
              activePanel.type === "add-directory"
                ? { type: "none" }
                : { type: "add-directory" }
            )
          }
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white shadow-sm transition-colors hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Job Source
        </button>

        {/* Mock sementara — ganti saat endpoint CV Fase 3 siap */}
        <MockUploadCvButton onNotify={onNotify} />
      </div>

      {(activePanel.type === "add-directory" ||
        activePanel.type === "edit-directory") && (
        <IntegrationDirectory
          mode={activePanel.type === "add-directory" ? "create" : "edit"}
          initialSource={
            activePanel.type === "edit-directory" ? activePanel.source : null
          }
          isInboxConnected={isInboxConnected}
          onSuccess={onSuccess}
          onError={(msg) => onNotify(msg)}
          onCancel={() => onChangePanel({ type: "none" })}
          onSwitchToInbox={() => onChangePanel({ type: "inbox-consent" })}
        />
      )}

      <IntegrationInbox
        consentOpen={activePanel.type === "inbox-consent"}
        editingSource={
          activePanel.type === "edit-inbox" ? activePanel.source : null
        }
        onCloseConsent={() => onChangePanel({ type: "none" })}
        onImapApproved={() => {
          onChangePanel({ type: "none" });
          onNotify(
            "Persetujuan IMAP tercatat di audit log. Silakan lengkapi kredensial server IMAP."
          );
        }}
        onSuccess={onSuccess}
        onError={(msg) => onNotify(msg)}
        onCancelEdit={() => onChangePanel({ type: "none" })}
      />

      {actionNotice && (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-600">
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => onNotify(null)}
            className="shrink-0 font-medium text-slate-400 hover:text-slate-700"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}