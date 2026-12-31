import { Suspense } from "react";
import { PlayGame } from "@/components/PlayGame";
import { isIsoDate, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { biotapShareMetadata } from "@/lib/og";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const date = params.date && isIsoDate(params.date) ? params.date : todayIso();
  const puzzleNumber = puzzleNumberForDate(date);
  return biotapShareMetadata({
    title: `Wallacea Birds #${puzzleNumber}`,
    description: "Play today's five birds by song and specimen on the living globe.",
    path: "/birds",
    imagePath: `/api/og?kind=daily&n=${puzzleNumber}`,
  });
}

type Props = {
  searchParams: Promise<{ date?: string; replay?: string }>;
};

async function BirdsInner({ searchParams }: Props) {
  const params = await searchParams;
  return <PlayGame modeParam="birds" dateParam={params.date} replayParam={params.replay} />;
}

export default function BirdsPage({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <main id="main-content" tabIndex={-1} className="grid h-[100dvh] place-items-center bg-[#00000f] text-[#d5e0da]">
          <h1 className="sr-only">Birds Mode</h1>
          Loading globe…
        </main>
      }
    >
      <BirdsInner searchParams={searchParams} />
    </Suspense>
  );
}
