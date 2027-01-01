import { AppShell } from "@/components/AppShell";
import { DeepTimeArchive } from "@/components/deepTime/DeepTimeArchive";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Lost Worlds archive",
  description: "Replay past Deep Time expeditions.",
  path: "/deep-time/archive",
});

export default function DeepTimeArchivePage() {
  return (
    <AppShell>
      <DeepTimeArchive />
    </AppShell>
  );
}
