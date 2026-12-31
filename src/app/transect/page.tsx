import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { TransectGame } from "@/components/transect/TransectGame";
import { isIsoDate, puzzleNumberForDate, todayIso } from "@/domain/daily";
import { biotapShareMetadata } from "@/lib/og";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; mode?: string }>;
}) {
  const params = await searchParams;
  const date = params.date && isIsoDate(params.date) ? params.date : todayIso();
  const puzzleNumber = puzzleNumberForDate(date);
  const practice = params.mode === "practice";
  return biotapShareMetadata({
    title: practice ? "Wallacea Transect Practice" : `Wallacea Transect #${puzzleNumber}`,
    description: "Place five species on Earth's vertical slice, from deep ocean to high peaks.",
    path: "/transect",
  });
}

type Props = {
  searchParams: Promise<{ date?: string; mode?: string }>;
};

async function TransectInner({ searchParams }: Props) {
  const params = await searchParams;
  return <TransectGame dateParam={params.date} modeParam={params.mode} />;
}

export default function TransectPage({ searchParams }: Props) {
  return (
    <AppShell>
      <Suspense fallback={<div className="grid min-h-[60dvh] place-items-center text-[#9aaba3]">Loading transect…</div>}>
        <TransectInner searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
