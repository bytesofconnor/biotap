import { Suspense } from "react";
import { PlayGame } from "@/components/PlayGame";

type Props = {
  searchParams: Promise<{ mode?: string; date?: string; pack?: string; replay?: string; challenge?: string }>;
};

async function PlayInner({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <PlayGame
      modeParam={params.mode}
      dateParam={params.date}
      packParam={params.pack}
      replayParam={params.replay}
      challengeParam={params.challenge}
    />
  );
}

export default function PlayPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<div className="grid h-[100dvh] place-items-center bg-[#00000f] text-[#9aaba3]">Loading globe…</div>}>
      <PlayInner searchParams={searchParams} />
    </Suspense>
  );
}
