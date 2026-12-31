import { FieldSlateHub } from "@/components/FieldSlateHub";
import { PlayDailyRoute } from "@/components/PlayDailyRoute";
import { isIsoDate, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { biotapShareMetadata } from "@/lib/og";
import { isPlayGameDeepLink, type PlaySearchParams } from "@/lib/playDeepLink";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<PlaySearchParams>;
}) {
  const params = await searchParams;
  if (!isPlayGameDeepLink(params)) {
    const puzzleNumber = puzzleNumberForDate(todayIso());
    return biotapShareMetadata({
      title: `Today's Field Slate · Daily #${puzzleNumber}`,
      description: "Four daily Wallacea expeditions: Daily 5, BioConnections, Relatives or Lookalikes, and Vertical Transect.",
      path: "/play",
    });
  }
  const date = params.date && isIsoDate(params.date) ? params.date : todayIso();
  const puzzleNumber = puzzleNumberForDate(date);
  if (params.challenge) {
    return biotapShareMetadata({
      title: "Wallacea Versus",
      description: "Challenge a friend on the same five species.",
      path: "/play",
      imagePath: "/api/og?kind=versus",
    });
  }
  return biotapShareMetadata({
    title: `Wallacea Daily #${puzzleNumber}`,
    description: "Play today's five species on the living globe.",
    path: "/play",
    imagePath: `/api/og?kind=daily&n=${puzzleNumber}`,
  });
}

export default async function PlayPage({ searchParams }: { searchParams: Promise<PlaySearchParams> }) {
  const params = await searchParams;
  if (isPlayGameDeepLink(params)) {
    return <PlayDailyRoute searchParams={searchParams} />;
  }
  return <FieldSlateHub />;
}
