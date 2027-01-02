"use client";

import { useSyncExternalStore } from "react";
import { DEEP_TIME_SPECIES } from "@/data/deepTime";
import { readFossilShelf } from "@/lib/deepTimeStorage";

function subscribe(listener: () => void) {
  window.addEventListener("biotap-storage", listener);
  return () => window.removeEventListener("biotap-storage", listener);
}

export function FossilShelf() {
  const snapshot = useSyncExternalStore(subscribe, () => JSON.stringify(readFossilShelf()), () => "[]");
  const found = JSON.parse(snapshot) as string[];
  const foundSet = new Set(found);

  return (
    <div className="deep-time-page ds-stack" data-testid="fossil-shelf">
      <p className="ds-kicker">Deep Time</p>
      <h1 className="font-serif text-3xl">Fossil Shelf</h1>
      <p className="text-[var(--ink-secondary)]">
        {found.length} of {DEEP_TIME_SPECIES.length} extinct species. This shelf stays apart from the living Field Atlas
        count.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {DEEP_TIME_SPECIES.map((species) => {
          const owned = foundSet.has(species.id);
          return (
            <div key={species.id} className="ds-card p-2" style={{ opacity: owned ? 1 : 0.72 }}>
              {owned ? (
                <img
                  src={species.plate}
                  alt=""
                  loading="lazy"
                  className="fossil-shelf-plate h-24 w-full object-contain p-1"
                />
              ) : (
                <div className="fossil-shelf-empty" aria-hidden="true" />
              )}
              <div className="mt-1 text-sm font-semibold leading-snug">{owned ? species.common : "Unfound fossil"}</div>
              <div className="text-xs leading-snug text-[var(--ink-muted)]">{owned ? species.timeChip : "Play Lost Worlds"}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
