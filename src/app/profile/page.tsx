import { ProfileView } from "@/components/ProfileView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Naturalist Profile · Wallacea",
  description: "Career rank, streaks, Daily 5 archive calendar, realm mastery, and field highlights from your local notebook.",
  path: "/profile",
});

export default function ProfilePage() {
  return <ProfileView />;
}
