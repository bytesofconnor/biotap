export const WWF_REALMS = [
  "Palearctic",
  "Nearctic",
  "Neotropical",
  "Afrotropical",
  "Indomalayan",
  "Australasian",
  "Antarctic",
  "Oceanic",
] as const;

export type BiogeographicRealm = (typeof WWF_REALMS)[number];

export const TAXON_GROUPS = [
  "Birds",
  "Mammals",
  "Reptiles & Amphibians",
  "Marine & Plants",
] as const;

export type TaxonGroup = (typeof TAXON_GROUPS)[number];

export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export type ConservationStatus =
  | "Least Concern"
  | "Near Threatened"
  | "Vulnerable"
  | "Endangered"
  | "Critically Endangered"
  | "Extinct in the Wild"
  | "Status unverified";

export type LngLat = {
  lng: number;
  lat: number;
};

export type RangePolygon = {
  type: "Polygon";
  coordinates: number[][][];
};

export type RangeMultiPolygon = {
  type: "MultiPolygon";
  coordinates: number[][][][];
};

export type RangeGeoJSON = RangePolygon | RangeMultiPolygon;

export type SpeciesMedia = {
  photoUrl: string;
  photoThumbUrl: string;
  photoCredit: string;
  photoLicense: string;
  audioUrl?: string;
  audioCredit?: string;
  /** Optional glTF/GLB specimen model for a 360° turntable. */
  model3dUrl?: string;
  /** Optional transparent 2D Cutout Field Plate for species without a GLB. */
  cutoutUrl?: string;
};

export type FieldNote = {
  binomial: string;
  realm: BiogeographicRealm;
  habitat: string;
  elevation: string;
  evolutionaryStory: string;
  body: string;
  family: string;
  order: string;
  biome: string;
  climate: string;
  fieldCues: string;
};

export type Species = {
  id: string;
  commonName: string;
  binomial: string;
  taxon: TaxonGroup;
  realm: BiogeographicRealm;
  difficulty: DifficultyTier;
  microEndemic: boolean;
  fieldHook: string;
  whyHere: string;
  fieldNote: FieldNote;
  biomeCue: string;
  conservation: ConservationStatus;
  range: RangeGeoJSON;
  centroid: LngLat;
  media: SpeciesMedia;
  storyTitle: string;
  packs?: string[];
  packDifficulty?: 1 | 2 | 3;
  driverId?: string;
  gbifTaxonKey?: number | null;
  inatTaxonId?: number | null;
  iucnCode?: "LC" | "NT" | "VU" | "EN" | "CR" | "EW" | "EX" | "DD" | null;
  scienceConfidence?: "HIGH" | "MEDIUM" | "LOW";
  provenanceLabel?: string;
  accuracyNote?: string;
};

export type GameMode = "daily" | "birds" | "endless" | "archive" | "pack" | "challenge";

export type DailyRound = {
  index: number;
  speciesId: string;
  difficulty: DifficultyTier;
  multiplier: number;
};

export type DailyPuzzle = {
  date: string;
  puzzleNumber: number;
  mode: "daily" | "birds";
  rounds: DailyRound[];
};

export type WhyHereOutcome = "correct" | "wrong" | "skipped";

export type RoundGuess = {
  speciesId: string;
  tap: LngLat;
  usedPhotoHint: boolean;
  usedDeductionHints?: number;
  distanceKm: number;
  insideRange: boolean;
  tappedRealm: BiogeographicRealm | null;
  baseScore: number;
  multiplier: number;
  points: number;
  percent: number;
  /** Optional Beat 2 result. Older stored runs omit this field. */
  whyHereOutcome?: WhyHereOutcome;
};

export type RunResult = {
  id: string;
  date: string;
  mode: GameMode;
  puzzleNumber: number;
  guesses: RoundGuess[];
  totalScore: number;
  maxScore: number;
  perfects: number;
  completedAt: string;
};

export type AtlasEntry = {
  speciesId: string;
  discoveredAt: string;
  bestPercent: number;
  bestPoints: number;
  timesSeen: number;
  lastMode: GameMode;
};

export type StreakState = {
  current: number;
  best: number;
  lastCompletedDate: string | null;
};

export type PlayerStats = {
  streak: StreakState;
  totalRuns: number;
  totalPerfects: number;
  bestDailyScore: number;
  birdsRuns: number;
};

export type NaturalistRank = {
  id: string;
  title: string;
  minDiscoveries: number;
  minMastery: number;
};

export type RealmMastery = {
  realm: BiogeographicRealm;
  discovered: number;
  total: number;
  percent: number;
};

export type ShareCard = {
  title: string;
  grid: string;
  text: string;
};
