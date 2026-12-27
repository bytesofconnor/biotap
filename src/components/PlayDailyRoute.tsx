import { Suspense } from "react";
import { PlayGame } from "@/components/PlayGame";
import type { PlaySearchParams } from "@/lib/playDeepLink";

type Props = {
  searchParams: Promise<PlaySearchParams>;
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
      specimenParam={params.specimen}
    />
  );
}

export function PlayDailyRoute({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="grid h-[100dvh] place-items-center bg-[#00000f] text-[#d5e0da]">
          <h1 className="sr-only">Daily 5</h1>
          Loading globe…
        </main>
      }
    >
      <PlayInner searchParams={searchParams} />
    </Suspense>
  );
}
