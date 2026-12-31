import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { CousinsGame } from "@/components/cousins/CousinsGame";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Relatives or Lookalikes",
  description: "Swivel two 3D lookalikes and make a snap field call: close family with an inherited trait, or distant branches that evolved separately?",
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
