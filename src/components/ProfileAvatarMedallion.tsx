"use client";

import { FieldEmblem } from "@/components/FieldEmblem";
import { SignatureSpeciesPortrait } from "@/components/SignatureSpeciesPortrait";
import { SPECIES_BY_ID } from "@/data";
import type { FieldAccent, GroupEmblem } from "@/domain/groups";
import { signatureSpeciesModelUrl } from "@/lib/signatureSpecies";

type Props = {
  mode: "species" | "emblem";
  speciesId: string | null;
  emblem: GroupEmblem;
  color: FieldAccent;
  displayName: string;
  size?: number;
};

export function ProfileAvatarMedallion({
  mode,
  speciesId,
  emblem,
  color,
  displayName,
  size = 76,
}: Props) {
  const species = speciesId ? SPECIES_BY_ID[speciesId] : undefined;
  const modelUrl = speciesId ? signatureSpeciesModelUrl(speciesId) : undefined;
  const showSpecies = mode === "species" && species && modelUrl;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      data-testid="profile-avatar-medallion"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(229,179,92,0.28) 0%, rgba(229,179,92,0.08) 45%, transparent 70%)",
        }}
      />
      <div
        className="relative h-full w-full overflow-hidden rounded-full"
        style={{
          background:
            "conic-gradient(from 210deg, #8C6A32, #E5C17B, #C89B4B, #F3D79A, #8C6A32)",
          padding: 3,
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-full bg-[#0D1512] p-[3px] ring-1 ring-[#1E7A56]/80">
          {showSpecies ? (
            <SignatureSpeciesPortrait
              speciesId={species.id}
              modelUrl={modelUrl}
              photoUrl={species.media.photoThumbUrl || species.media.photoUrl}
              commonName={species.commonName}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <FieldEmblem
                emblem={emblem}
                color={color}
                size={Math.round(size * 0.78)}
                title={`${displayName} field emblem`}
              />
            </div>
          )}
        </div>
      </div>
      {showSpecies ? (
        <span
          className="absolute -right-0.5 -bottom-0.5 rounded-full border border-[#C89B4B] bg-[#13221B] px-1.5 py-0.5 text-[length:var(--text-2xs)] leading-none font-semibold tracking-[0.08em] text-[#E5C17B]"
          aria-hidden
        >
          3D
        </span>
      ) : null}
      <span className="sr-only">
        {showSpecies ? `${species.commonName} signature species` : `${displayName} field emblem`}
      </span>
    </div>
  );
}
