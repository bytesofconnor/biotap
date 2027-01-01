"use client";

import dynamic from "next/dynamic";

export const LazyDeepTimeGlobe = dynamic(
  () => import("@/components/deepTime/DeepTimeGlobe").then((mod) => mod.DeepTimeGlobe),
  {
    ssr: false,
    loading: () => <div className="deep-time-globe" aria-hidden="true" />,
  },
);
