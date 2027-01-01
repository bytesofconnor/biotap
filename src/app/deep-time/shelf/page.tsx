import { AppShell } from "@/components/AppShell";
import { FossilShelf } from "@/components/deepTime/FossilShelf";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Fossil Shelf",
  description: "Extinct species collected in Deep Time, kept apart from the living atlas.",
  path: "/deep-time/shelf",
});

export default function FossilShelfPage() {
  return (
    <AppShell>
      <FossilShelf />
    </AppShell>
  );
}
