import { ArchiveView } from "@/components/ArchiveView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Archive · Wallacea",
  description: "Play any free Daily 5 from the archive calendar.",
  path: "/archive",
});

export default function ArchivePage() {
  return <ArchiveView />;
}
