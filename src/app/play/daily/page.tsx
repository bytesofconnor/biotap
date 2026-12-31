import { PlayDailyRoute } from "@/components/PlayDailyRoute";
import { isIsoDate, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { biotapShareMetadata } from "@/lib/og";
import type { PlaySearchParams } from "@/lib/playDeepLink";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<PlaySearchParams>;
}) {
  const params = await searchParams;
  const date = params.date && isIsoDate(params.date) ? params.date : todayIso();
  const puzzleNumber = puzzleNumberForDate(date);
  if (params.challenge) {
    return biotapShareMetadata({
      title: "Wallacea Versus",
      description: "Challenge a friend on the same five species.",
      path: "/play/daily",
      imagePath: "/api/og?kind=versus",
    });
  }
  return biotapShareMetadata({
    title: `Wallacea Daily #${puzzleNumber}`,
    description: "Play today's five species on the living globe.",
    path: "/play/daily",
    imagePath: `/api/og?kind=daily&n=${puzzleNumber}`,
  });
}

export default function PlayDailyPage({ searchParams }: { searchParams: Promise<PlaySearchParams> }) {
  return <PlayDailyRoute searchParams={searchParams} />;
}
