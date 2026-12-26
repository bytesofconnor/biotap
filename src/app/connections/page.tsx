import { Suspense } from "react";
import { ConnectionsGame } from "@/components/connections/ConnectionsGame";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "BioConnections · BioTap",
  description: "A daily 4×4 nature puzzle. Group sixteen species by habitat, lifestyle, and evolutionary twists.",
  path: "/connections",
});

export default function ConnectionsPage() {
  return (
    <Suspense fallback={<div className="grid min-h-[50dvh] place-items-center text-[var(--ink-muted)]">Loading today’s grid…</div>}>
      <ConnectionsGame />
    </Suspense>
  );
}
