/** Storage keys and run shapes shared by progress helpers that must not load the species catalog. */
export const TRANSECT_STORAGE_KEY = "biotap:v1:transect";
export const TRANSECT_RUN_MAX = 500;

export type TransectMode = "daily" | "practice";

export type TransectGuess = {
  speciesId: string;
  meters: number;
  score: number;
  insideBand: boolean;
  distanceMeters: number;
};

export type TransectRun = {
  date: string;
  mode: TransectMode;
  puzzleNumber: number;
  speciesIds: string[];
  guesses: TransectGuess[];
  totalScore: number;
  completedAt: string;
};
