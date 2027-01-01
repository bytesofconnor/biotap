import { findCousinsDailyRun, readCousinsProgress, readCousinsRuns } from "@/domain/cousinsOrTwins";
import { todayIso } from "@/domain/daily";
import { TRANSECT_RUN_MAX } from "@/domain/transectKeys";
import { readConnectionsStore } from "@/lib/connectionsStorage";
import { loadPlaySession } from "@/lib/playSession";
import { loadRuns } from "@/lib/storage";
import { readTransectProgress, readTransectRun } from "@/lib/transectStorage";

export type FieldSlateGameId = "daily" | "connections" | "cousins" | "transect";

export type FieldSlateStatus = "idle" | "playing" | "done";

export type FieldSlateCardState = {
  id: FieldSlateGameId;
  status: FieldSlateStatus;
  href: string;
  replayHref?: string;
  progressLabel: string | null;
  resultLabel: string | null;
  cta: string;
};

export type FieldSlateSnapshot = {
  today: string;
  completedCount: number;
  cards: FieldSlateCardState[];
  nextGame: FieldSlateCardState | null;
  continueHref: string;
  continueLabel: string;
};

const GAME_ORDER: FieldSlateGameId[] = ["daily", "connections", "cousins", "transect"];

const GAME_NAMES: Record<FieldSlateGameId, string> = {
  daily: "Daily 5",
  connections: "BioConnections",
  cousins: "Relatives or Lookalikes?",
  transect: "Vertical Transect",
};

const GAME_CTA: Record<FieldSlateGameId, { idle: string; playing: string; done: string }> = {
  daily: { idle: "Play Daily 5", playing: "Resume Daily 5", done: "Review Daily 5" },
  connections: { idle: "Play grid", playing: "Resume grid", done: "Review grid" },
  cousins: { idle: "Play face-off", playing: "Resume face-off", done: "Review face-off" },
  transect: { idle: "Play Transect", playing: "Resume Transect", done: "Review Transect" },
};

function formatScore(score: number, max: number): string {
  return `${score.toLocaleString("en-US")} / ${max.toLocaleString("en-US")}`;
}

function dailyCard(today: string): FieldSlateCardState {
  const run = loadRuns().find((entry) => entry.date === today && entry.mode === "daily");
  if (run) {
    return {
      id: "daily",
      status: "done",
      href: "/play/daily",
      replayHref: "/play/daily?replay=1",
      progressLabel: null,
      resultLabel: formatScore(run.totalScore, run.maxScore || 1000),
      cta: GAME_CTA.daily.done,
    };
  }
  const session = loadPlaySession();
  const inProgress =
    session &&
    session.date === today &&
    session.mode === "daily" &&
    !session.packSlug &&
    !session.specimenId &&
    !session.challenge &&
    !session.replay &&
    (session.runStarted || session.guesses.length > 0 || session.roundIndex > 0);
  if (inProgress && session) {
    const round = Math.min(5, Math.max(1, session.roundIndex + 1));
    return {
      id: "daily",
      status: "playing",
      href: "/play/daily",
      progressLabel: `Round ${round} of 5`,
      resultLabel: null,
      cta: GAME_CTA.daily.playing,
    };
  }
  return {
    id: "daily",
    status: "idle",
    href: "/play/daily",
    progressLabel: null,
    resultLabel: null,
    cta: GAME_CTA.daily.idle,
  };
}

function connectionsCard(today: string): FieldSlateCardState {
  const run = readConnectionsStore().runs[today];
  if (run && run.status !== "playing") {
    return {
      id: "connections",
      status: "done",
      href: "/connections",
      progressLabel: null,
      resultLabel: `${run.solvedGroupIds.length}/3 solved`,
      cta: GAME_CTA.connections.done,
    };
  }
  if (run?.status === "playing") {
    const solved = run.solvedGroupIds.length;
    return {
      id: "connections",
      status: "playing",
      href: "/connections",
      progressLabel: solved > 0 ? `${solved}/3 groups found` : "Grid in progress",
      resultLabel: null,
      cta: GAME_CTA.connections.playing,
    };
  }
  return {
    id: "connections",
    status: "idle",
    href: "/connections",
    progressLabel: null,
    resultLabel: null,
    cta: GAME_CTA.connections.idle,
  };
}

function cousinsCard(today: string): FieldSlateCardState {
  const storage = typeof window === "undefined" ? null : window.localStorage;
  const run = findCousinsDailyRun(readCousinsRuns(storage), today);
  if (run) {
    return {
      id: "cousins",
      status: "done",
      href: "/cousins",
      progressLabel: null,
      resultLabel: `${run.score}/5 correct`,
      cta: GAME_CTA.cousins.done,
    };
  }
  const progress = readCousinsProgress(storage);
  if (progress?.date === today) {
    const round = Math.min(5, Math.max(1, progress.index + 1));
    return {
      id: "cousins",
      status: "playing",
      href: "/cousins",
      progressLabel: `Matchup ${round} of 5`,
      resultLabel: null,
      cta: GAME_CTA.cousins.playing,
    };
  }
  return {
    id: "cousins",
    status: "idle",
    href: "/cousins",
    progressLabel: null,
    resultLabel: null,
    cta: GAME_CTA.cousins.idle,
  };
}

function transectCard(today: string): FieldSlateCardState {
  const run = readTransectRun(today, "daily");
  if (run) {
    return {
      id: "transect",
      status: "done",
      href: "/transect",
      progressLabel: null,
      resultLabel: formatScore(run.totalScore, TRANSECT_RUN_MAX),
      cta: GAME_CTA.transect.done,
    };
  }
  const progress = readTransectProgress();
  if (progress?.date === today && progress.mode === "daily") {
    const round = Math.min(5, Math.max(1, progress.roundIndex + 1));
    return {
      id: "transect",
      status: "playing",
      href: "/transect",
      progressLabel: `Round ${round} of 5`,
      resultLabel: null,
      cta: GAME_CTA.transect.playing,
    };
  }
  return {
    id: "transect",
    status: "idle",
    href: "/transect",
    progressLabel: null,
    resultLabel: null,
    cta: GAME_CTA.transect.idle,
  };
}

export function readFieldSlate(today = todayIso()): FieldSlateSnapshot {
  if (typeof window === "undefined") {
    const cards = GAME_ORDER.map((id) => ({
      id,
      status: "idle" as const,
      href: id === "daily" ? "/play/daily" : `/${id === "cousins" ? "cousins" : id}`,
      progressLabel: null,
      resultLabel: null,
      cta: GAME_CTA[id].idle,
    }));
    return {
      today,
      completedCount: 0,
      cards,
      nextGame: cards[0] ?? null,
      continueHref: "/play/daily",
      continueLabel: "Continue Today's Slate",
    };
  }

  const cards = [dailyCard(today), connectionsCard(today), cousinsCard(today), transectCard(today)];
  const completedCount = cards.filter((card) => card.status === "done").length;
  const nextGame = cards.find((card) => card.status !== "done") ?? null;
  const started = cards.some((card) => card.status !== "idle");

  let continueHref = nextGame?.href ?? "/play/daily";
  let continueLabel = "Continue Today's Slate";
  if (!nextGame) {
    continueHref = "/play/daily";
    continueLabel = "Review Today's Slate";
  } else if (started) {
    continueLabel = nextGame.status === "playing" ? `Resume ${GAME_NAMES[nextGame.id]}` : `Next up: ${GAME_NAMES[nextGame.id]}`;
  }

  return { today, completedCount, cards, nextGame, continueHref, continueLabel };
}

export function fieldSlateGameName(id: FieldSlateGameId): string {
  return GAME_NAMES[id];
}
