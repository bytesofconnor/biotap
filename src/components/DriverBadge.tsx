"use client";

import { useState } from "react";
import { DriverIcon } from "@/components/art/BioTapIcons";
import { artDriverId } from "@/components/art/artIds";
import type { SpeciesDriver } from "@/lib/earthForces/drivers";

type Props = {
  driver: SpeciesDriver;
  showWhy?: boolean;
  onLearnMore?: () => void;
};

export function DriverBadge({ driver, showWhy = false, onLearnMore }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2">
      <button
        type="button"
        aria-label={`Earth force: ${driver.label}`}
        title={driver.meta.blurb}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-6 items-center gap-1.5 rounded-full border px-2 text-[12px] font-medium"
        style={{
          color: driver.meta.color,
          background: driver.meta.tint,
          borderColor: driver.meta.border,
        }}
      >
        <DriverIcon driverId={artDriverId(driver.driverId)} size={14} />
        {driver.label}
      </button>
      {showWhy && <p className="mt-1.5 text-xs leading-relaxed text-[#c5d2cb]">{driver.why}</p>}
      {open && (
        <div className="mt-2 rounded-xl border border-white/10 bg-black/30 p-2 text-xs text-[#d5e0da]">
          <p>{driver.meta.blurb}</p>
          {onLearnMore && (
            <button
              type="button"
              className="mt-1 text-[#e6a84c]"
              onClick={onLearnMore}
            >
              Learn more →
            </button>
          )}
        </div>
      )}
    </div>
  );
}
