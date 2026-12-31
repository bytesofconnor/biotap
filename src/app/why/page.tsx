import { AppShell } from "@/components/AppShell";
import { WhyPage } from "@/components/why/WhyPage";
import { biotapShareMetadata } from "@/lib/og";
import "@/styles/why.css";

export const metadata = biotapShareMetadata({
  title: "Why Life Lives Where It Does · Wallacea",
  description:
    "A field-atlas invitation to biogeography: why lemurs live only on Madagascar, why a narrow strait can split two worlds, and why paying attention is the start of caring.",
  path: "/why",
});

export default function WhyRoutePage() {
  return (
    <AppShell>
      <WhyPage />
    </AppShell>
  );
}
