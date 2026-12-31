import { Suspense } from "react";
import { PathsHub } from "@/components/paths/PathsHub";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Learning Paths",
  description: "Easy, Medium, and Hard field trails — free guided practice that never touches your Daily streak.",
  path: "/paths",
});

type Props = {
  searchParams: Promise<{ tier?: string }>;
};

async function PathsInner({ searchParams }: Props) {
  const params = await searchParams;
  return <PathsHub tierParam={params.tier} />;
}

export default function PathsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="grid min-h-[50dvh] place-items-center text-[var(--ink-muted)]">Loading paths…</div>}>
      <PathsInner searchParams={searchParams} />
    </Suspense>
  );
}
