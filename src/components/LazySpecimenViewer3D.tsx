"use client";

import dynamic from "next/dynamic";

export const LazySpecimenViewer3D = dynamic(
  () => import("@/components/SpecimenViewer3D").then((mod) => mod.SpecimenViewer3D),
  { ssr: false },
);
