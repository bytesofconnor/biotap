import publishedSchedule from "@/data/publishedSchedule.json";

export type PublishedScheduleFile = {
  through: string;
  catalogIds: string[];
  daily: Record<string, string[]>;
  birds: Record<string, string[]>;
  stories: Record<string, string[]>;
  connections: Record<string, string>;
  cousins: Record<string, string[]>;
  transect: Record<string, string[]>;
  packs: Record<string, Record<string, string[]>>;
};

export const PUBLISHED_SCHEDULE = publishedSchedule as PublishedScheduleFile;

/** Inclusive last published day. Live 2027 scheduling starts the next UTC date. */
export const PUBLISHED_SCHEDULE_THROUGH = PUBLISHED_SCHEDULE.through;

export const PUBLISHED_CATALOG_IDS = new Set(PUBLISHED_SCHEDULE.catalogIds);

export function isPublishedScheduleDate(date: string): boolean {
  return date <= PUBLISHED_SCHEDULE_THROUGH;
}

export function publishedCatalogFilter<T extends { id: string }>(items: T[], date: string): T[] {
  if (!isPublishedScheduleDate(date)) return items;
  return items.filter((item) => PUBLISHED_CATALOG_IDS.has(item.id));
}

export function publishedDailyIds(date: string): string[] | null {
  return PUBLISHED_SCHEDULE.daily[date] ?? null;
}

export function publishedBirdIds(date: string): string[] | null {
  return PUBLISHED_SCHEDULE.birds[date] ?? null;
}

export function publishedStoryIds(date: string): string[] | null {
  return PUBLISHED_SCHEDULE.stories[date] ?? null;
}

export function publishedConnectionsId(date: string): string | null {
  return PUBLISHED_SCHEDULE.connections[date] ?? null;
}

export function publishedCousinsPairIds(date: string): string[] | null {
  return PUBLISHED_SCHEDULE.cousins[date] ?? null;
}

export function publishedTransectIds(date: string): string[] | null {
  return PUBLISHED_SCHEDULE.transect[date] ?? null;
}

export function publishedPackIds(date: string, slug: string): string[] | null {
  return PUBLISHED_SCHEDULE.packs[date]?.[slug] ?? null;
}
