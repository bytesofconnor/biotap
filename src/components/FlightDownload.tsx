"use client";

import { useState, useSyncExternalStore } from "react";
import {
  downloadFlightPack,
  readFlightPackServerSnapshot,
  readFlightPackSnapshot,
  subscribeFlightPack,
  type FlightPackProgress,
} from "@/lib/offline/flightPack";
import { readOfflineSnapshot, readOnlineServerSnapshot, subscribeOnline } from "@/lib/offline/online";

type Props = {
  variant?: "card" | "compact" | "drawer" | "footer";
};

export function FlightDownload({ variant = "compact" }: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<FlightPackProgress | null>(null);
  const packSnapshot = useSyncExternalStore(subscribeFlightPack, readFlightPackSnapshot, readFlightPackServerSnapshot);
  const [readyAt, countText] = packSnapshot.split("|");
  const count = Number(countText ?? "0") || 0;
  const offline = useSyncExternalStore(subscribeOnline, readOfflineSnapshot, readOnlineServerSnapshot);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      await downloadFlightPack(setProgress);
    } catch {
      setError("Could not finish the flight pack. Try again while you still have a signal.");
    } finally {
      setBusy(false);
    }
  };

  const ready = Boolean(readyAt) && !busy;
  const percent = progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
  const label = busy
    ? `Caching flight pack: ${progress?.done ?? 0} / ${progress?.total ?? 0} assets…`
    : ready
      ? "Flight Ready ✓ (Offline Mode Ready)"
      : "Download for Flight";

  const quiet = variant === "drawer" || variant === "footer" || variant === "compact";

  return (
    <div
      className="flex min-w-0 flex-col gap-2"
      data-testid={variant === "drawer" ? "flight-download-drawer" : variant === "footer" ? "flight-download-footer" : "flight-download-compact"}
    >
      {offline ? (
        <p className="ds-chip w-fit" data-tone="brass">
          Offline · Flight Mode
        </p>
      ) : null}
      <button
        type="button"
        data-testid={variant === "footer" ? "download-for-flight-footer" : "download-for-flight"}
        onClick={() => void start()}
        disabled={busy}
        className={
          quiet
            ? "ds-btn-quiet w-full justify-start px-1 text-left text-[length:var(--text-xs)]"
            : "ds-btn-primary"
        }
      >
        {label}
      </button>
      {busy ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
          <div className="h-full bg-[var(--accent-brass)]" style={{ width: `${percent}%` }} />
        </div>
      ) : null}
      {ready ? (
        <p className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">{count} items cached for Daily 5, Field Stories, practice, Connections, Relatives, Transect, Paths, and Atlas</p>
      ) : variant === "footer" ? (
        <p className="text-[length:var(--text-xs)] text-[var(--ink-muted)]">
          Cache today’s games, specimens, and the globe for airplane mode.
        </p>
      ) : null}
      {error ? <p className="text-[length:var(--text-xs)] text-[var(--accent-brass)]">{error}</p> : null}
    </div>
  );
}
