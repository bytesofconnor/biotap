import { Suspense } from "react";
import { AtlasView } from "@/components/AtlasView";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Field Atlas · Wallacea",
  description: "Browse discovered species, ranges, and biogeographic realms.",
  path: "/atlas",
});

export default function AtlasPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="grid min-h-[100dvh] place-items-center text-[#d5e0da]">
          <h1 className="sr-only">Field Atlas</h1>
          Loading atlas…
        </main>
      }
    >
      <AtlasView />
    </Suspense>
  );
}
