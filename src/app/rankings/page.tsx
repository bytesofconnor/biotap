import { RankingsView } from "@/components/RankingsView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Field Scientist Rankings · Wallacea",
  description: "Official Daily 5 and Birds ladders for individuals and groups, with honest early-field standings.",
  path: "/rankings",
});

export default function RankingsPage() {
  return <RankingsView />;
}
