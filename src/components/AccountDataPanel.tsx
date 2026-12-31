"use client";

import { useRef, useState } from "react";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { FieldConfirmDialog } from "@/components/field/FieldConfirmDialog";
import { useFieldToast } from "@/components/field/fieldToast";
import { GoogleSignInCard } from "@/components/GoogleSignInCard";
import { downloadFieldBackup, importFieldBackup, parseFieldBackup, resetLocalProgress } from "@/lib/fieldBackup";
import { leaveAllLocalGroups, resetLocalGroupsCache } from "@/lib/localGroups";
import { clearFieldDossier } from "@/lib/fieldDossier";
import { deleteRemoteProfile } from "@/lib/profileClient";
import { notifyPlayerStore } from "@/lib/player-store";

export function AccountDataPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { showToast } = useFieldToast();
  const [error, setError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<unknown>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [wipeCloud, setWipeCloud] = useState(false);

  const closeReset = () => {
    setResetOpen(false);
    setResetArmed(false);
    setWipeCloud(false);
  };

  return (
    <section id="account-data-panel" className="topo-card rounded-[var(--radius-card)] p-4" data-testid="account-data-panel">
      <h2 className="font-serif text-[length:var(--text-lg)]">Account & Data</h2>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        Keep a portable copy of this Field Dossier, scores, streaks, and Atlas finds.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Portable Field Backup</h3>
        <div className="flex flex-wrap gap-2">
          <FieldActionButton
            idleLabel="Export JSON"
            pendingLabel="Exporting…"
            successLabel="Exported"
            onAction={() => {
              downloadFieldBackup();
              showToast({ message: "Backup downloaded", tone: "success" });
              setError(null);
            }}
          />
          <button
            type="button"
            className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
            onClick={() => fileRef.current?.click()}
          >
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              void file.text().then((text) => {
                try {
                  parseFieldBackup(text);
                  setPendingImport(text);
                  setError(null);
                } catch (caught) {
                  const message = caught instanceof Error ? caught.message : "Could not read that backup.";
                  setPendingImport(null);
                  setError(message);
                  showToast({ message, tone: "error" });
                }
              });
            }}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Reset local progress</h3>
        <button
          type="button"
          className="btn-ghost inline-flex min-h-11 w-fit cursor-pointer items-center rounded-full px-4 text-sm"
          onClick={() => {
            setResetOpen(true);
            setResetArmed(false);
          }}
        >
          Reset local progress
        </button>
      </div>

      <div className="mt-5">
        <GoogleSignInCard parked />
      </div>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-[#e6a84c]">
          {error}
        </p>
      ) : null}

      <FieldConfirmDialog
        open={pendingImport != null}
        title="Restore this backup?"
        description="Current local progress on this device will be replaced."
        confirmLabel="Restore backup"
        pendingLabel="Restoring…"
        successLabel="Restored"
        onClose={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport == null) return;
          importFieldBackup(pendingImport);
          notifyPlayerStore();
          setPendingImport(null);
          showToast({ message: "Backup restored", tone: "success" });
        }}
      />

      <FieldConfirmDialog
        open={resetOpen}
        title={resetArmed ? "Erase this notebook?" : "Reset local progress?"}
        description={
          <div>
            <p>
              {resetArmed
                ? "Confirm once more to erase scores, streaks, Atlas finds, and the Field Dossier on this device."
                : "This clears scores, streaks, Atlas finds, and the Field Dossier on this device."}
            </p>
            <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={wipeCloud}
                onChange={(event) => setWipeCloud(event.target.checked)}
              />
              Also delete the live Field Dossier and leave groups
            </label>
          </div>
        }
        confirmLabel={resetArmed ? "Erase notebook" : "Continue"}
        pendingLabel="Erasing…"
        successLabel="Progress reset"
        tone="destructive"
        onClose={closeReset}
        onConfirm={async () => {
          if (!resetArmed) {
            setResetArmed(true);
            return false;
          }
          if (wipeCloud) {
            leaveAllLocalGroups();
            await deleteRemoteProfile();
          }
          resetLocalProgress();
          clearFieldDossier();
          resetLocalGroupsCache();
          notifyPlayerStore();
          closeReset();
          showToast({ message: "Progress reset", tone: "destructive" });
        }}
      />
    </section>
  );
}
