import dailyPins from "@/data/dailyPins.json";

export type DailyPinFile = {
  start: string;
  through: string;
  days: Record<string, string[]>;
};

export const DAILY_PINS = dailyPins as DailyPinFile;

export function pinnedDailySpeciesIds(date: string): string[] | null {
  const ids = DAILY_PINS.days[date];
  if (!ids || ids.length !== 5) return null;
  return ids;
}

export function pinnedDailyDates(): string[] {
  return Object.keys(DAILY_PINS.days).sort();
}
