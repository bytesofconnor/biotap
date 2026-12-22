import { ArchiveView } from "@/components/ArchiveView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Archive · BioTap",
  description: "Replay prior Daily 5 puzzles from the field archive.",
  path: "/archive",
});

export default function ArchivePage() {
  return <ArchiveView />;
}
