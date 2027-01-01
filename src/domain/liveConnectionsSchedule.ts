import liveConnectionsSchedule from "../data/liveConnectionsSchedule.json";

const LIVE_CONNECTIONS = liveConnectionsSchedule as Record<string, string>;

export function liveConnectionsPuzzleId(date: string): string | null {
  return LIVE_CONNECTIONS[date] ?? null;
}
