"use client";

import dynamic from "next/dynamic";

function HeroGlobeFallback() {
  return (
    <div
      className="flex h-full w-full items-center justify-center rounded-full bg-[radial-gradient(circle_at_38%_34%,#1b4d6e_0%,#0c263b_62%,#06111c_100%)]"
      aria-hidden
    >
      <svg viewBox="0 0 220 220" className="h-full w-full">
        <circle cx="110" cy="110" r="82" fill="#0c263b" stroke="#f0b35a" strokeOpacity="0.45" strokeWidth="1.2" />
        <ellipse cx="110" cy="110" rx="38" ry="81" fill="none" stroke="#f0b35a" strokeOpacity="0.22" strokeWidth="0.9" />
        <path d="M30 110H190" stroke="#4ade80" strokeOpacity="0.38" strokeWidth="1" strokeDasharray="3 3" />
        <path
          d="M78 74C96 64 128 70 136 92C142 108 130 134 114 148C100 136 92 118 82 104C74 92 70 80 78 74Z"
          fill="#4ade80"
          fillOpacity="0.24"
          stroke="#4ade80"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

const HeroGlobeThree = dynamic(
  () => import("@/components/art/HeroGlobeThree").then((mod) => mod.HeroGlobeThree),
  {
    ssr: false,
    loading: () => <HeroGlobeFallback />,
  },
);

export function LazyHeroGlobe({ className }: { className?: string }) {
  return <HeroGlobeThree className={className} />;
}
