import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";
import { DeepTimeGame } from "@/components/deepTime/DeepTimeGame";
import { biotapShareMetadata } from "@/lib/og";

export const metadata = biotapShareMetadata({
  title: "Wallacea Lost Worlds",
  description: "A daily Deep Time expedition: five extinct species on ancient Earth.",
  path: "/deep-time/play",
});

type Props = {
  searchParams: Promise<{ date?: string; mode?: string; pack?: string }>;
};

async function PlayInner({ searchParams }: Props) {
  const params = await searchParams;
  return <DeepTimeGame dateParam={params.date} modeParam={params.mode} packParam={params.pack} />;
}

export default function DeepTimePlayPage({ searchParams }: Props) {
  return (
    <AppShell>
      <Suspense fallback={<div className="grid min-h-[60dvh] place-items-center text-[#9aaba3]">Loading Lost Worlds…</div>}>
        <PlayInner searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
