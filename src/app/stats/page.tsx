import { StatsView } from "@/components/StatsView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Field Stats · BioTap",
  description: "Review Daily 5 scores, streaks, and realm mastery.",
  path: "/stats",
});

export default function StatsPage() {
  return <StatsView />;
}
