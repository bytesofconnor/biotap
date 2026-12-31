import { AppShell } from "@/components/AppShell";
import { BioScanner } from "@/components/scanner/BioScanner";
import { biotapShareMetadata } from "@/lib/og";
import "@/styles/bio-scanner.css";

export const metadata = biotapShareMetadata({
  title: "Bio-Scanner · Wallacea",
  description: "Scan a wildlife photo, learn the field marks, and stamp honest sightings onto your Life List.",
  path: "/scan",
});

export default function ScanPage() {
  return (
    <AppShell>
      <BioScanner />
    </AppShell>
  );
}
