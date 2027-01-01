import liveCousinsSchedule from "../data/liveCousinsSchedule.json";

const LIVE_COUSINS = liveCousinsSchedule as Record<string, string[]>;

export function liveCousinsPairIds(date: string): string[] | null {
  return LIVE_COUSINS[date] ?? null;
}
