"use client";

import { useEffect, useState, type ComponentType } from "react";
import { SpecimenPhoto } from "@/components/SpecimenPhoto";
import { loadSpecimenViewerModule } from "@/lib/prefetchSpecimenViewer";

type SpecimenViewer3DProps = {
  speciesId: string;
  modelUrl: string;
  photoUrl: string;
  commonName: string;
  inspect?: boolean;
  enabled: boolean;
  onInspect: () => void;
  hideInspectBadge?: boolean;
  fill?: boolean;
  pageScroll?: boolean;
  onUnavailable?: () => void;
  onReady?: () => void;
};

function SpecimenViewerFallback({
  speciesId,
  photoUrl,
  commonName,
  fill = false,
}: Pick<SpecimenViewer3DProps, "speciesId" | "photoUrl" | "commonName" | "fill">) {
  return (
    <div
      data-testid="specimen-3d-host"
      data-specimen-live="false"
      data-specimen-load="loading"
      className={`relative w-full overflow-hidden ${fill ? "h-full min-h-0" : "aspect-[4/3]"}`}
      style={{ background: "radial-gradient(circle at 50% 32%, #2a3a30 0%, #15241c 72%)" }}
    >
      <SpecimenPhoto
        speciesId={speciesId}
        src={photoUrl}
        alt={commonName}
        variant="plate"
        className="absolute inset-0"
      />
      <div
        data-testid="specimen-3d-loading"
        className="pointer-events-none absolute inset-x-0 bottom-3 z-[2] flex justify-center"
        role="status"
        aria-live="polite"
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-black/55 px-2.5 py-1 text-[length:var(--text-2xs)] tracking-[0.06em] text-[#f3ead7]">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent-brass)] motion-safe:animate-pulse" />
          Loading specimen
        </span>
      </div>
    </div>
  );
}

export function LazySpecimenViewer3D(props: SpecimenViewer3DProps) {
  const [Viewer, setViewer] = useState<ComponentType<SpecimenViewer3DProps> | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadSpecimenViewerModule()
      .then((mod) => {
        if (!cancelled) setViewer(() => (mod as { SpecimenViewer3D: ComponentType<SpecimenViewer3DProps> }).SpecimenViewer3D);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!Viewer) {
    return (
      <SpecimenViewerFallback
        speciesId={props.speciesId}
        photoUrl={props.photoUrl}
        commonName={props.commonName}
        fill={props.fill}
      />
    );
  }

  return <Viewer {...props} />;
}
