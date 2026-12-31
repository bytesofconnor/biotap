import { GroupsView } from "@/components/GroupsView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Groups · Wallacea",
  description: "Create or join a free private group of 2–20 naturalists.",
  path: "/groups",
});

export default function GroupsPage() {
  return <GroupsView />;
}
