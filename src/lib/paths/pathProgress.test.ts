import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  PATH_PROGRESS_KEY,
  continueTarget,
  emptyPathProgress,
  loadPathProgress,
  pathLessonCounts,
  recordExamAttempt,
  recordUnitAttempt,
  recoverPathProgress,
  savePathProgress,
} from "@/lib/paths/pathProgress";
import { evaluateExam, EXAM_DEFINITIONS, selectExamRounds } from "@/lib/paths/examRules";
import { normalizeUnitPercent, plateForPercent, selectUnitRounds } from "@/lib/paths/selectUnitRounds";
import { LEARNING_PATHS } from "@/content/learningPaths";
import { SUITE_BILLING_ENABLED, canAccess } from "@/lib/entitlements";

describe("pathProgress store", () => {
  beforeEach(() => {
    const memory = new Map<string, string>();
    const localStorageMock = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
      clear: () => memory.clear(),
    };
    vi.stubGlobal("localStorage", localStorageMock);
    vi.stubGlobal("window", {
      localStorage: localStorageMock,
      dispatchEvent: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it("recovers from corrupt JSON", () => {
    expect(recoverPathProgress(null).version).toBe(1);
    expect(recoverPathProgress({ units: { bad: 1 } }).units).toEqual({});
    expect(recoverPathProgress({ version: 1, units: {}, exams: {}, certifications: {}, missedSpecies: ["x"] }).missedSpecies).toEqual([
      "x",
    ]);
  });

  it("persists unit attempts without touching daily keys", () => {
    let store = emptyPathProgress();
    store = recordUnitAttempt(store, "islands-life-cut-off-by-sea", "unit-1", 82, "silver", ["aye-aye"]);
    savePathProgress(store);
    const raw = window.localStorage.getItem(PATH_PROGRESS_KEY);
    expect(raw).toContain("islands-life-cut-off-by-sea/unit-1");
    expect(window.localStorage.getItem("biotap:v1:runs")).toBeNull();
    expect(window.localStorage.getItem("biotap:v1:stats")).toBeNull();
    expect(window.localStorage.getItem("biotap.packs.stats.v1")).toBeNull();
    const reloaded = loadPathProgress();
    expect(reloaded.units["islands-life-cut-off-by-sea/unit-1"]?.bestPercent).toBe(82);
  });

  it("records exam pass into certifications", () => {
    let store = emptyPathProgress();
    store = recordExamAttempt(store, "easy", 88, true);
    expect(store.exams.easy?.passed).toBe(true);
    expect(store.certifications.easy?.percent).toBe(88);
  });

  it("continue labels stay concise without Start/Resume prefixes", () => {
    const fresh = continueTarget(emptyPathProgress());
    expect(fresh?.label).toBe("The green belt at the equator");
    expect(fresh?.label.startsWith("Start ")).toBe(false);
    expect(fresh?.pathSlug).toBe("reading-the-planets-belts");
    expect(fresh?.pathCode).toBe("E1");
    expect(fresh?.completedLessons).toBe(0);
    expect(fresh?.totalLessons).toBe(5);
    expect(fresh?.percent).toBe(0);
    expect(fresh?.attempted).toBe(false);

    let store = emptyPathProgress();
    store = {
      ...store,
      units: {
        "wallaces-line/unit-2": {
          status: "in_progress",
          roundsCompleted: 1,
          bestPercent: 40,
          plate: null,
          attempts: 1,
          updatedAt: "2026-12-22T12:00:00.000Z",
        },
      },
      lastActive: {
        pathSlug: "wallaces-line",
        unitSlug: "unit-2",
        tier: "medium",
        updatedAt: "2026-12-22T12:00:00.000Z",
      },
    };
    const resume = continueTarget(store);
    expect(resume?.label).toBe("Wallacea: the in-between islands");
    expect(resume?.label.startsWith("Resume ")).toBe(false);
    expect(resume?.pathCode).toBe("M1");
    expect(resume?.attempted).toBe(true);
    expect(resume?.completedLessons).toBe(0);
    expect(resume?.totalLessons).toBe(5);
  });

  it("path lesson counts use completed units+check, not roundsCompleted", () => {
    let store = emptyPathProgress();
    store = {
      ...store,
      units: {
        "reading-the-planets-belts/unit-1": {
          status: "complete",
          roundsCompleted: 99,
          bestPercent: 80,
          plate: "silver",
          attempts: 1,
          completedAt: "2026-12-22T12:00:00.000Z",
          updatedAt: "2026-12-22T12:00:00.000Z",
        },
        "reading-the-planets-belts/unit-2": {
          status: "complete",
          roundsCompleted: 99,
          bestPercent: 80,
          plate: "silver",
          attempts: 1,
          completedAt: "2026-12-22T12:00:00.000Z",
          updatedAt: "2026-12-22T12:00:00.000Z",
        },
      },
    };
    const counts = pathLessonCounts(store, "reading-the-planets-belts");
    expect(counts).toEqual({ completedLessons: 2, totalLessons: 5, percent: 40 });
    const target = continueTarget(store);
    expect(target?.pathSlug).toBe("reading-the-planets-belts");
    expect(target?.completedLessons).toBe(2);
    expect(target?.totalLessons).toBe(5);
    expect(target?.percent).toBe(40);
  });
});

describe("selectUnitRounds + plates", () => {
  it("is deterministic for the same attempt", () => {
    const path = LEARNING_PATHS[0]!;
    const unit = path.units[1]!;
    const a = selectUnitRounds({ pathSlug: path.slug, unitSlug: unit.slug, speciesIds: unit.speciesIds, attempt: 2 });
    const b = selectUnitRounds({ pathSlug: path.slug, unitSlug: unit.slug, speciesIds: unit.speciesIds, attempt: 2 });
    expect(a.speciesIds).toEqual(b.speciesIds);
    expect(a.multipliers).toEqual(b.multipliers);
    expect(a.speciesIds.length).toBeLessThanOrEqual(5);
    expect(a.speciesIds.length).toBeGreaterThanOrEqual(3);
  });

  it("normalizes percent and assigns plates", () => {
    expect(normalizeUnitPercent([90, 80, 70])).toBe(80);
    expect(plateForPercent(90)).toBe("gold");
    expect(plateForPercent(70)).toBe("silver");
    expect(plateForPercent(50)).toBe("bronze");
    expect(plateForPercent(49)).toBeNull();
  });
});

describe("exam rules", () => {
  it("easy pass bar is 70 and hard forbids low rounds", () => {
    expect(EXAM_DEFINITIONS.easy.passPercent).toBe(70);
    expect(EXAM_DEFINITIONS.medium.passPercent).toBe(75);
    expect(EXAM_DEFINITIONS.hard.passPercent).toBe(80);
    const fail = evaluateExam("hard", [
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: true },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: true },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: true },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: true },
      { percent: 20, distanceKm: 800, insideRange: false, microEndemic: false },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: false },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: false },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: false },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: false },
      { percent: 90, distanceKm: 0, insideRange: true, microEndemic: false },
    ]);
    expect(fail.passed).toBe(false);
    expect(fail.message.startsWith("Not yet")).toBe(true);
  });

  it("selectExamRounds is deterministic", () => {
    const a = selectExamRounds({ tier: "medium", attempt: 1 });
    const b = selectExamRounds({ tier: "medium", attempt: 1 });
    expect(a.speciesIds).toEqual(b.speciesIds);
    expect(a.speciesIds).toHaveLength(10);
  });
});

describe("entitlements seam", () => {
  it("keeps billing off and access open", () => {
    expect(SUITE_BILLING_ENABLED).toBe(false);
    expect(canAccess("paths")).toBe(true);
  });
});
