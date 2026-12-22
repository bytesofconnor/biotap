"use client";

import dynamic from "next/dynamic";
import { GlobeSkeleton } from "@/components/GlobeSkeleton";
import type { GlobeCanvasProps } from "@/components/GlobeCanvas";

const GlobeCanvasInner = dynamic(
  () => import("@/components/GlobeCanvas").then((mod) => mod.GlobeCanvas),
  {
    ssr: false,
    loading: () => <GlobeSkeleton />,
  },
);

export function GlobeCanvas(props: GlobeCanvasProps) {
  return <GlobeCanvasInner {...props} />;
}
