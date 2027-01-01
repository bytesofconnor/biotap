import { DAILY_HISTOGRAM_BUCKETS } from "@/domain/percentile";

export const RANK_FIELD_COPY: Record<string, string> = {
  "trail-scribe": "The notebook is open. Five pins start the map.",
  "ridge-walker": "A few ranges in. The ridgeline is starting to make sense.",
  "canopy-reader": "You are reading shade, fruit, and the birds that give a forest away.",
  "range-mapper": "Coasts, ice edges, and river corridors are becoming landmarks.",
  "realm-naturalist": "Whole realms are lining up — climate first, then the species that keep it.",
  "field-naturalist": "Isolation, relief, and climate are reading as one field guide.",
};

export function rankFieldCopy(rankId: string): string {
  return RANK_FIELD_COPY[rankId] ?? "Keep a clean field log. The planet rewards careful pins.";
}

export type TodayFieldNote = {
  id: string;
  title: string;
  copy: string;
  tone: "brass" | "emerald";
};

export function todayFieldNotes(input: {
  today: string;
  streak: number;
  lastCompletedDate: string | null;
  todayScore: number | null;
  todayPerfects: number;
  scoreRankTitle: string | null;
  discoveredToday: number;
  rankTitle: string;
}): TodayFieldNote[] {
  const notes: TodayFieldNote[] = [];
  if (input.todayScore != null && input.scoreRankTitle) {
    notes.push({
      id: "daily-score",
      title: input.scoreRankTitle,
      copy: `You scored ${input.todayScore} on today's Daily 5. The planet kept the receipts.`,
      tone: "brass",
    });
  }
  if (input.todayPerfects > 0) {
    notes.push({
      id: "perfects",
      title: input.todayPerfects === 1 ? "Pinpoint" : `Pinpoint ×${input.todayPerfects}`,
      copy:
        input.todayPerfects === 1
          ? "One pin landed inside the range. The species noticed."
          : `${input.todayPerfects} pins landed inside the range. Show-off, in a field-journal way.`,
      tone: "emerald",
    });
  }
  if (input.discoveredToday > 0) {
    notes.push({
      id: "discoveries",
      title: input.discoveredToday === 1 ? "New page" : `${input.discoveredToday} new pages`,
      copy:
        input.discoveredToday === 1
          ? "A species entered the atlas today. The notebook got heavier."
          : `${input.discoveredToday} species entered the atlas today. The field log is filling in.`,
      tone: "emerald",
    });
  }
  if (input.streak > 0 && input.lastCompletedDate === input.today) {
    notes.push({
      id: "streak",
      title: input.streak === 1 ? "First light" : `${input.streak}-day streak`,
      copy:
        input.streak === 1
          ? "Day one is on the books. Come back tomorrow and the trail stays warm."
          : `${input.streak} mornings in a row. The globe is starting to recognize you.`,
      tone: "brass",
    });
  }
  if (notes.length === 0 && input.rankTitle) {
    return notes;
  }
  return notes;
}

export function isDailyHistogram(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === DAILY_HISTOGRAM_BUCKETS &&
    value.every((count) => typeof count === "number" && Number.isFinite(count) && count >= 0)
  );
}

export function histogramHasSample(buckets: number[] | null | undefined): boolean {
  return Boolean(buckets && buckets.some((count) => count > 0));
}

export function formatPlayersToday(totalPlayers: number): string {
  return `${totalPlayers.toLocaleString("en-US")} naturalists so far today`;
}

type Point = { x: number; y: number };

export function histogramCurvePoints(
  buckets: number[],
  width: number,
  height: number,
  padX = 8,
  padY = 10,
): Point[] {
  const innerW = Math.max(1, width - padX * 2);
  const innerH = Math.max(1, height - padY * 2);
  const peak = Math.max(...buckets, 1);
  return buckets.map((count, index) => ({
    x: padX + (index / Math.max(1, buckets.length - 1)) * innerW,
    y: padY + innerH - (count / peak) * innerH,
  }));
}

export function smoothCurvePath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  let path = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const current = points[i]!;
    const next = points[i + 1]!;
    const midX = (current.x + next.x) / 2;
    path += ` C ${midX.toFixed(2)} ${current.y.toFixed(2)}, ${midX.toFixed(2)} ${next.y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return path;
}

export function scoreMarkerX(score: number, width: number, padX = 8): number {
  const clamped = Math.max(0, Math.min(1000, score));
  return padX + (clamped / 1000) * Math.max(1, width - padX * 2);
}
