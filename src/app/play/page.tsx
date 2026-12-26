import { Suspense } from "react";
import { PlayGame } from "@/components/PlayGame";
import { isIsoDate, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { biotapShareMetadata } from "@/lib/og";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; date?: string; challenge?: string }>;
}) {
  const params = await searchParams;
  const date = params.date && isIsoDate(params.date) ? params.date : todayIso();
  const puzzleNumber = puzzleNumberForDate(date);
  if (params.challenge) {
    return biotapShareMetadata({
      title: "BioTap Versus",
      description: "Challenge a friend on the same five species.",
      path: "/play",
      imagePath: "/api/og?kind=versus",
    });
  }
  return biotapShareMetadata({
    title: `BioTap Daily #${puzzleNumber}`,
    description: "Play today's five species on the living globe.",
    path: "/play",
    imagePath: `/api/og?kind=daily&n=${puzzleNumber}`,
  });
}

type Props = {
  searchParams: Promise<{
    mode?: string;
    date?: string;
    pack?: string;
    replay?: string;
    challenge?: string;
    specimen?: string;
  }>;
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

export default function PlayPage({ searchParams }: Props) {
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
