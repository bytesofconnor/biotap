import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { CousinsGame } from "@/components/cousins/CousinsGame";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "BioTap Cousins or Twins",
  description: "Swivel two 3D lookalikes and make a snap field call: shared ancestor, or lookalike evolution?",
  path: "/cousins",
});

export default function CousinsPage() {
  return (
    <AppShell>
      <Suspense fallback={<div className="grid min-h-[40vh] place-items-center text-[#9aaba3]">Loading face-off…</div>}>
        <CousinsGame />
      </Suspense>
    </AppShell>
  );
}
