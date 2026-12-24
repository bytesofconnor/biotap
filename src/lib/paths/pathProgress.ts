import type { PathTier, PathSlug } from "@/content/learningPaths";
import { PATH_SLUGS, LEARNING_PATHS } from "@/content/learningPaths";
import type { plateForPercent } from "@/lib/paths/selectUnitRounds";

export const PATH_PROGRESS_KEY = "biotap:v1:pathProgress";

export type UnitPlate = NonNullable<ReturnType<typeof plateForPercent>>;

export type UnitProgress = {
  status: "locked" | "available" | "in_progress" | "complete";
  roundsCompleted: number;
  bestPercent: number;
  plate: UnitPlate | null;
  attempts: number;
  completedAt?: string;
  updatedAt: string;
};

export type ExamProgress = {
  attempts: number;
  bestPercent: number;
  passed: boolean;
  passedAt?: string;
  lastScore?: number;
};

export type CertificationProgress = {
  earnedAt: string;
  percent: number;
};

export type PathProgressStore = {
  version: 1;
  units: Record<string, UnitProgress>;
  exams: Partial<Record<PathTier, ExamProgress>>;
  certifications: Partial<Record<PathTier, CertificationProgress>>;
  lastActive?: {
    pathSlug: PathSlug;
    unitSlug: string;
    tier: PathTier;
    updatedAt: string;
  };
  missedSpecies: string[];
};

export function unitKey(pathSlug: string, unitSlug: string): string {
  return `${pathSlug}/${unitSlug}`;
}

export function emptyPathProgress(): PathProgressStore {
  return {
    version: 1,
    units: {},
    exams: {},
    certifications: {},
    missedSpecies: [],
  };
}

/** Cached server snapshot for useSyncExternalStore. Must keep a stable identity. */
export const SERVER_PATH_PROGRESS: PathProgressStore = emptyPathProgress();

export function getServerPathProgress(): PathProgressStore {
  return SERVER_PATH_PROGRESS;
}

function isUnitProgress(value: unknown): value is UnitProgress {
  if (!value || typeof value !== "object") return false;
  const row = value as UnitProgress;
  return (
    typeof row.status === "string" &&
    typeof row.roundsCompleted === "number" &&
    typeof row.bestPercent === "number" &&
    typeof row.attempts === "number" &&
    typeof row.updatedAt === "string"
  );
}

export function recoverPathProgress(raw: unknown): PathProgressStore {
  const base = emptyPathProgress();
  if (!raw || typeof raw !== "object") return base;
  const input = raw as Partial<PathProgressStore>;
  const units: Record<string, UnitProgress> = {};
  if (input.units && typeof input.units === "object") {
    for (const [key, value] of Object.entries(input.units)) {
      if (isUnitProgress(value)) {
        units[key] = {
          status: value.status,
          roundsCompleted: value.roundsCompleted,
          bestPercent: value.bestPercent,
          plate: value.plate ?? null,
          attempts: value.attempts,
          completedAt: value.completedAt,
          updatedAt: value.updatedAt,
        };
      }
    }
  }
  const exams: PathProgressStore["exams"] = {};
  if (input.exams && typeof input.exams === "object") {
    for (const tier of ["easy", "medium", "hard"] as PathTier[]) {
      const row = (input.exams as Record<string, ExamProgress>)[tier];
      if (row && typeof row.attempts === "number") {
        exams[tier] = {
          attempts: row.attempts,
          bestPercent: row.bestPercent ?? 0,
          passed: Boolean(row.passed),
          passedAt: row.passedAt,
          lastScore: row.lastScore,
        };
      }
    }
  }
  const certifications: PathProgressStore["certifications"] = {};
  if (input.certifications && typeof input.certifications === "object") {
    for (const tier of ["easy", "medium", "hard"] as PathTier[]) {
      const row = (input.certifications as Record<string, CertificationProgress>)[tier];
      if (row && typeof row.earnedAt === "string" && typeof row.percent === "number") {
        certifications[tier] = { earnedAt: row.earnedAt, percent: row.percent };
      }
    }
  }
  let lastActive: PathProgressStore["lastActive"];
  if (
    input.lastActive &&
    typeof input.lastActive.pathSlug === "string" &&
    PATH_SLUGS.includes(input.lastActive.pathSlug as PathSlug) &&
    typeof input.lastActive.unitSlug === "string"
  ) {
    lastActive = {
      pathSlug: input.lastActive.pathSlug as PathSlug,
      unitSlug: input.lastActive.unitSlug,
      tier: input.lastActive.tier ?? "easy",
      updatedAt: input.lastActive.updatedAt ?? new Date().toISOString(),
    };
  }
  const missedSpecies = Array.isArray(input.missedSpecies)
    ? input.missedSpecies.filter((id): id is string => typeof id === "string")
    : [];
  return { version: 1, units, exams, certifications, lastActive, missedSpecies };
}

let cached: PathProgressStore | null = null;

export function loadPathProgress(): PathProgressStore {
  if (typeof window === "undefined") return SERVER_PATH_PROGRESS;
  if (cached) return cached;
  try {
    const raw = window.localStorage.getItem(PATH_PROGRESS_KEY);
    cached = raw ? recoverPathProgress(JSON.parse(raw) as unknown) : emptyPathProgress();
    return cached;
  } catch {
    cached = emptyPathProgress();
    return cached;
  }
}

export function subscribePathProgress(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = () => {
    cached = null;
    onStoreChange();
  };
  window.addEventListener("biotap-storage", onStorage);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("biotap-storage", onStorage);
    window.removeEventListener("storage", onStorage);
  };
}

export function savePathProgress(store: PathProgressStore): void {
  if (typeof window === "undefined") return;
  cached = store;
  window.localStorage.setItem(PATH_PROGRESS_KEY, JSON.stringify(store));
  window.dispatchEvent(new Event("biotap-storage"));
}

export function recordUnitAttempt(
  store: PathProgressStore,
  pathSlug: PathSlug,
  unitSlug: string,
  percent: number,
  plate: UnitPlate | null,
  missed: string[],
): PathProgressStore {
  const key = unitKey(pathSlug, unitSlug);
  const now = new Date().toISOString();
  const current = store.units[key];
  const bestPercent = Math.max(current?.bestPercent ?? 0, percent);
  const bestPlate =
    plateRank(plate) >= plateRank(current?.plate ?? null) ? plate : (current?.plate ?? null);
  const complete = percent >= 50;
  const path = LEARNING_PATHS.find((item) => item.slug === pathSlug);
  return {
    ...store,
    units: {
      ...store.units,
      [key]: {
        status: complete ? "complete" : "in_progress",
        roundsCompleted: Math.max(current?.roundsCompleted ?? 0, 1),
        bestPercent,
        plate: complete ? bestPlate : current?.plate ?? null,
        attempts: (current?.attempts ?? 0) + 1,
        completedAt: complete ? current?.completedAt ?? now : current?.completedAt,
        updatedAt: now,
      },
    },
    lastActive: path
      ? { pathSlug, unitSlug, tier: path.tier, updatedAt: now }
      : store.lastActive,
    missedSpecies: mergeMissed(store.missedSpecies, missed),
  };
}

export function recordExamAttempt(
  store: PathProgressStore,
  tier: PathTier,
  percent: number,
  passed: boolean,
): PathProgressStore {
  const now = new Date().toISOString();
  const current = store.exams[tier];
  const bestPercent = Math.max(current?.bestPercent ?? 0, percent);
  const already = Boolean(current?.passed);
  const certifications = { ...store.certifications };
  if (passed && !certifications[tier]) {
    certifications[tier] = { earnedAt: now, percent };
  } else if (passed && certifications[tier] && percent > certifications[tier]!.percent) {
    certifications[tier] = { earnedAt: certifications[tier]!.earnedAt, percent };
  }
  return {
    ...store,
    exams: {
      ...store.exams,
      [tier]: {
        attempts: (current?.attempts ?? 0) + 1,
        bestPercent,
        passed: already || passed,
        passedAt: already ? current?.passedAt : passed ? now : undefined,
        lastScore: percent,
      },
    },
    certifications,
  };
}

function plateRank(plate: UnitPlate | null): number {
  if (plate === "gold") return 3;
  if (plate === "silver") return 2;
  if (plate === "bronze") return 1;
  return 0;
}

function mergeMissed(existing: string[], next: string[]): string[] {
  const set = new Set(existing);
  for (const id of next) set.add(id);
  return [...set].slice(-40);
}

/** Lesson keys for a path: 4 units + Field Check = 5. */
export function pathLessonKeys(pathSlug: PathSlug): string[] {
  const path = LEARNING_PATHS.find((item) => item.slug === pathSlug);
  if (!path) return [];
  return [...path.units.map((unit) => unitKey(pathSlug, unit.slug)), unitKey(pathSlug, "check")];
}

export function pathLessonCounts(
  store: PathProgressStore,
  pathSlug: PathSlug,
): { completedLessons: number; totalLessons: number; percent: number } {
  const keys = pathLessonKeys(pathSlug);
  if (keys.length === 0) return { completedLessons: 0, totalLessons: 5, percent: 0 };
  const completedLessons = keys.filter((key) => store.units[key]?.status === "complete").length;
  return {
    completedLessons,
    totalLessons: keys.length,
    percent: Math.round((completedLessons / keys.length) * 100),
  };
}

export function pathCompletionPercent(store: PathProgressStore, pathSlug: PathSlug): number {
  return pathLessonCounts(store, pathSlug).percent;
}

export function tierCompletionPercent(store: PathProgressStore, tier: PathTier): number {
  const paths = LEARNING_PATHS.filter((path) => path.tier === tier);
  if (paths.length === 0) return 0;
  const scores = paths.map((path) => pathCompletionPercent(store, path.slug));
  return Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length);
}

export type ContinueTarget = {
  href: string;
  label: string;
  pathSlug: PathSlug | null;
  pathTitle: string | null;
  pathCode: string | null;
  completedLessons: number;
  totalLessons: number;
  percent: number;
  /** True when the target unit has any stored attempt (or status beyond locked/available). */
  attempted: boolean;
};

function pathMeta(pathSlug: PathSlug): Pick<ContinueTarget, "pathSlug" | "pathTitle" | "pathCode"> {
  const path = LEARNING_PATHS.find((item) => item.slug === pathSlug);
  if (!path) return { pathSlug, pathTitle: null, pathCode: null };
  return { pathSlug, pathTitle: path.title, pathCode: path.code };
}

function unitAttempted(store: PathProgressStore, pathSlug: PathSlug, unitSlug: string): boolean {
  const row = store.units[unitKey(pathSlug, unitSlug)];
  if (!row) return false;
  return row.attempts > 0 || row.status === "in_progress" || row.status === "complete";
}

function continuePayload(
  store: PathProgressStore,
  pathSlug: PathSlug,
  unitSlug: string,
  label: string,
): ContinueTarget {
  const counts = pathLessonCounts(store, pathSlug);
  return {
    href: `/paths/${pathSlug}/${unitSlug}`,
    label,
    ...pathMeta(pathSlug),
    ...counts,
    attempted: unitAttempted(store, pathSlug, unitSlug),
  };
}

export function continueTarget(store: PathProgressStore): ContinueTarget | null {
  if (store.lastActive) {
    const { pathSlug, unitSlug } = store.lastActive;
    const key = unitKey(pathSlug, unitSlug);
    const row = store.units[key];
    if (!row || row.status !== "complete") {
      return continuePayload(store, pathSlug, unitSlug, titleFor(pathSlug, unitSlug));
    }
  }
  for (const path of LEARNING_PATHS) {
    for (const unit of path.units) {
      const key = unitKey(path.slug, unit.slug);
      const row = store.units[key];
      if (!row || row.status !== "complete") {
        return continuePayload(
          store,
          path.slug,
          unit.slug,
          // Prefer the unit title alone — CONTINUE + Start/Resume already imply action.
          unit.title,
        );
      }
    }
    const checkKey = unitKey(path.slug, "check");
    if (store.units[checkKey]?.status !== "complete") {
      return continuePayload(store, path.slug, "check", `${path.shortTitle} Field Check`);
    }
  }
  return {
    href: "/paths?tier=easy",
    label: "Review Learning Paths",
    pathSlug: null,
    pathTitle: null,
    pathCode: null,
    completedLessons: 0,
    totalLessons: 5,
    percent: 100,
    attempted: true,
  };
}

function titleFor(pathSlug: string, unitSlug: string): string {
  const path = LEARNING_PATHS.find((item) => item.slug === pathSlug);
  if (!path) return "Learning Path";
  if (unitSlug === "check") return `${path.shortTitle} Field Check`;
  const unit = path.units.find((item) => item.slug === unitSlug);
  return unit?.title ?? path.title;
}
