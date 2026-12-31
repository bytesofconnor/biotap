import { Suspense } from "react";
import { PlayGame } from "@/components/PlayGame";
import { biotapShareMetadata } from "@/lib/og";

type Props = {
  searchParams: Promise<{ challenge?: string; score?: string }>;
};

export async function generateMetadata({ searchParams }: Props) {
  const params = await searchParams;
  return biotapShareMetadata({
    title: "Wallacea Versus",
    description: "Challenge a friend on the same five species.",
    path: "/versus",
    imagePath: params.score ? `/api/og?kind=versus&score=${encodeURIComponent(params.score)}` : "/api/og?kind=versus",
  });
}

async function VersusInner({ searchParams }: Props) {
  const params = await searchParams;
  return <PlayGame modeParam="challenge" challengeParam={params.challenge} />;
}

export default function VersusPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="grid h-[100dvh] place-items-center bg-[#00000f] text-[#9aaba3]">Loading versus…</div>}>
      <VersusInner searchParams={searchParams} />
    </Suspense>
  );
}
