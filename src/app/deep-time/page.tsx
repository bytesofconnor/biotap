import { AppShell } from "@/components/AppShell";
import { DeepTimeHub } from "@/components/deepTime/DeepTimeHub";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Deep Time",
  description: "Place extinct species on the Earth of their time.",
  path: "/deep-time",
});

export default function DeepTimePage() {
  return (
    <AppShell>
      <DeepTimeHub />
    </AppShell>
  );
}
