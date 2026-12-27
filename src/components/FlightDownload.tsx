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
  variant?: "card" | "compact" | "drawer";
};

export function FlightDownload({ variant = "card" }: Props) {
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

  if (variant === "drawer") {
    return (
      <div className="flex flex-col gap-2" data-testid="flight-download-drawer">
        {offline ? (
          <p className="inline-flex w-fit rounded-full border border-[#e6a84c]/35 px-2 py-0.5 text-[11px] tracking-[0.08em] text-[#f3ead7]">
            Offline · Flight Mode
          </p>
        ) : null}
        <button
          type="button"
          data-testid="download-for-flight"
          onClick={() => void start()}
          disabled={busy}
          className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-[12px] border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-3 text-sm font-medium text-[var(--accent-brass)]"
        >
          {label}
        </button>
        {busy ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <div className="h-full bg-[var(--accent-brass)]" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
        {ready ? <p className="text-[length:var(--text-xs)] text-[var(--ink-secondary)]">{count} items cached for the flight</p> : null}
        {error ? <p className="text-[length:var(--text-xs)] text-[#f0b35a]">{error}</p> : null}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className="flex flex-col gap-2" data-testid="flight-download-compact">
        {offline ? (
          <p className="inline-flex w-fit rounded-full border border-[#e6a84c]/35 px-2 py-0.5 text-[11px] tracking-[0.08em] text-[#f3ead7]">
            Offline · Flight Mode
          </p>
        ) : null}
        <button
          type="button"
          data-testid="download-for-flight"
          onClick={() => void start()}
          disabled={busy}
          className="btn-ghost inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm"
        >
          {label}
        </button>
        {busy ? (
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <div className="h-full bg-[var(--accent-brass)]" style={{ width: `${percent}%` }} />
          </div>
        ) : null}
        {ready ? <p className="text-xs text-[var(--ink-secondary)]">{count} items cached for the flight</p> : null}
        {error ? <p className="text-xs text-[#f0b35a]">{error}</p> : null}
      </div>
    );
  }

  return (
    <section className="topo-card rounded-[28px] p-[var(--pad-card)]" data-testid="flight-download-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">AIRPLANE MODE</p>
          <h2 className="font-serif mt-1 text-[length:var(--text-lg)]">Download for Flight</h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--ink-secondary)]">
            Cache the globe, species photos, cutout field plates, birdsong, and 3D specimens so Daily 5 still works with the cabin Wi-Fi off.
          </p>
        </div>
        {offline ? (
          <p className="inline-flex rounded-full border border-[#e6a84c]/35 px-3 py-1 text-[11px] tracking-[0.08em] text-[#f3ead7]">
            Offline · Flight Mode
          </p>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          data-testid="download-for-flight"
          onClick={() => void start()}
          disabled={busy}
          className="btn-primary inline-flex min-h-11 items-center rounded-full px-4 py-2.5 text-sm"
        >
          {label}
        </button>
        {ready ? <p className="text-sm text-[var(--ink-secondary)]">{count} items cached</p> : null}
      </div>
      {busy ? (
        <div className="mt-3">
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-[var(--accent-brass)] transition-[width]" style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-2 text-xs tracking-[0.04em] text-[var(--ink-muted)]">{label}</p>
        </div>
      ) : null}
      {error ? <p className="mt-2 text-sm text-[#f0b35a]">{error}</p> : null}
    </section>
  );
}
