import { Suspense } from "react";
import { AtlasView } from "@/components/AtlasView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Field Atlas · BioTap",
  description: "Browse discovered species, ranges, and biogeographic realms.",
  path: "/atlas",
});

export default function AtlasPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[100dvh] place-items-center text-[#9aaba3]">Loading atlas…</div>}>
      <AtlasView />
    </Suspense>
  );
}
