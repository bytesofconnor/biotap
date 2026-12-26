"use client";

import { useRef, useState } from "react";
import { GoogleSignInCard } from "@/components/GoogleSignInCard";
import { downloadFieldBackup, importFieldBackup, parseFieldBackup, resetLocalProgress } from "@/lib/fieldBackup";
import { leaveAllLocalGroups, resetLocalGroupsCache } from "@/lib/localGroups";
import { clearFieldDossier } from "@/lib/fieldDossier";
import { deleteRemoteProfile } from "@/lib/profileClient";
import { notifyPlayerStore } from "@/lib/player-store";

export function AccountDataPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<unknown>(null);
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0);
  const [wipeCloud, setWipeCloud] = useState(false);

  return (
    <section className="topo-card rounded-[24px] p-4" data-testid="account-data-panel">
      <h2 className="font-serif text-[length:var(--text-lg)]">Account & Data</h2>
      <p className="mt-2 text-sm text-[var(--ink-secondary)]">
        Keep a portable copy of this Field Dossier, scores, streaks, and Atlas finds.
      </p>

      <div className="mt-4 flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Portable Field Backup</h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
            onClick={() => {
              downloadFieldBackup();
              setMessage("Backup downloaded.");
              setError(null);
            }}
          >
            Export JSON
          </button>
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
            className="sr-only"
            aria-label="Import field backup"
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
                  setPendingImport(null);
                  setError(caught instanceof Error ? caught.message : "Could not read that backup.");
                }
              });
            }}
          />
        </div>
        {pendingImport ? (
          <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] p-3">
            <p className="text-sm text-[var(--ink-primary)]">Restore this backup on this device? Current local progress will be replaced.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => {
                  try {
                    importFieldBackup(pendingImport);
                    notifyPlayerStore();
                    setPendingImport(null);
                    setMessage("Backup restored.");
                  } catch (caught) {
                    setError(caught instanceof Error ? caught.message : "Could not restore that backup.");
                  }
                }}
              >
                Confirm restore
              </button>
              <button
                type="button"
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => setPendingImport(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-5 flex flex-col gap-3">
        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">Reset local progress</h3>
        {resetStep === 0 ? (
          <button
            type="button"
            className="btn-ghost inline-flex min-h-11 w-fit cursor-pointer items-center rounded-full px-4 text-sm"
            onClick={() => setResetStep(1)}
          >
            Reset local progress
          </button>
        ) : (
          <div className="rounded-2xl border border-[var(--border-default)] p-3">
            <p className="text-sm text-[var(--ink-secondary)]">
              {resetStep === 1
                ? "This clears scores, streaks, Atlas finds, and the Field Dossier on this device."
                : "Confirm once more to erase this notebook."}
            </p>
            <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={wipeCloud}
                onChange={(event) => setWipeCloud(event.target.checked)}
              />
              Also delete the live Field Dossier and leave groups
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => {
                  if (resetStep === 1) {
                    setResetStep(2);
                    return;
                  }
                  void (async () => {
                    if (wipeCloud) {
                      leaveAllLocalGroups();
                      await deleteRemoteProfile();
                    }
                    resetLocalProgress();
                    clearFieldDossier();
                    resetLocalGroupsCache();
                    notifyPlayerStore();
                    setResetStep(0);
                    setWipeCloud(false);
                    setMessage("Local progress cleared.");
                  })();
                }}
              >
                {resetStep === 1 ? "Continue" : "Erase notebook"}
              </button>
              <button
                type="button"
                className="btn-ghost inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm"
                onClick={() => {
                  setResetStep(0);
                  setWipeCloud(false);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5">
        <GoogleSignInCard parked />
      </div>

      {message ? (
        <p role="status" className="mt-3 text-sm text-[var(--accent-emerald)]">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm text-[#e6a84c]">
          {error}
        </p>
      ) : null}
    </section>
  );
}
