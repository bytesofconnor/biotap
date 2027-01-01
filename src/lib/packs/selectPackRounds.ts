import { PRACTICE_PACKS, type PackSlug, type PracticePack } from "@/content/practicePacks";
import { packMetaFor } from "@/data/packMembership";
import { hashString, mulberry32 } from "@/domain/daily";
import { publishedPackIds } from "@/domain/publishedSchedule";
import { LIVE_SCHEDULE_START, selectScheduledPackIds } from "@/domain/speciesSchedule";
import type { Species } from "@/domain/types";
import { hasBirdModeRecording } from "@/data/verifiedBirdAudio";
import { getBirdCallProfile } from "@/lib/birdAudio";
import { driverForSpecies, EARTH_FORCES_PACK_DRIVERS } from "@/lib/earthForces/drivers";

export type PackSession = {
  slug: PackSlug;
  dateISO: string;
  seed: number;
  attempt: number;
  nonce: number;
  speciesIds: [string, string, string, string, string];
  multipliers: [1, 1, 2, 3, 3];
};

export function packSeed(slug: PackSlug, dateISO: string, attempt = 0, nonce = 0): number {
  return hashString(`pack:${slug}:${dateISO}:${attempt}:${nonce}`);
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  }
  return copy;
}

export function packPool(pack: PracticePack, corpus: Species[]): Species[] {
  if (pack.slug === "birdsong-masters") {
    return corpus.filter((species) => species.taxon === "Birds" && hasBirdModeRecording(species.id));
  }
  if (pack.slug === "earth-forces") {
    return corpus.filter((species) => EARTH_FORCES_PACK_DRIVERS.includes(driverForSpecies(species).driverId));
  }
  if (pack.slug === "gondwana-relics") {
    return corpus.filter((species) => driverForSpecies(species).driverId === "gondwana-relic");
  }
  return corpus.filter((species) => species.packs?.includes(pack.slug));
}

export function packIsPlayable(pack: PracticePack, corpus: Species[]): boolean {
  return packPool(pack, corpus).length >= 5;
}

function tierOf(species: Species): 1 | 2 | 3 {
  return species.packDifficulty ?? (species.difficulty <= 2 ? 1 : species.difficulty === 3 ? 2 : 3);
}

function takeFrom(
  tiers: Record<1 | 2 | 3, Species[]>,
  preferred: 1 | 2 | 3,
  used: Set<string>,
): Species | null {
  const order: Array<1 | 2 | 3> =
    preferred === 1 ? [1, 2, 3] : preferred === 2 ? [2, 1, 3] : [3, 2, 1];
  for (const tier of order) {
    const next = tiers[tier].find((species) => !used.has(species.id));
    if (next) return next;
  }
  return null;
}

function applyDiversity(slug: PackSlug, chosen: Species[], pool: Species[], rng: () => number): Species[] {
  const next = [...chosen];
  const unused = () => pool.filter((species) => !next.some((item) => item.id === species.id));

  const swapIn = (predicate: (species: Species) => boolean) => {
    const candidate = unused().find(predicate);
    if (!candidate) return;
    const replaceAt = next.findIndex((species) => !predicate(species));
    if (replaceAt >= 0) next[replaceAt] = candidate;
  };

  if (slug === "island-endemics") {
    const counts = new Map<string, number>();
    for (const species of next) {
      const group = packMetaFor(species.id, species.difficulty, species.taxon).islandGroup ?? species.id;
      counts.set(group, (counts.get(group) ?? 0) + 1);
    }
    for (const [group, count] of counts) {
      if (count <= 2) continue;
      const extras = next
        .map((species, index) => ({ species, index }))
        .filter((row) => (packMetaFor(row.species.id, row.species.difficulty, row.species.taxon).islandGroup ?? row.species.id) === group);
      for (const extra of extras.slice(2)) {
        const replacement = unused().find((species) => {
          const other = packMetaFor(species.id, species.difficulty, species.taxon).islandGroup ?? species.id;
          return (counts.get(other) ?? 0) < 2;
        });
        if (replacement) {
          next[extra.index] = replacement;
          counts.set(group, (counts.get(group) ?? 1) - 1);
        }
      }
    }
  }

  if (slug === "wallacea-australasia") {
    const sideOf = (species: Species) => packMetaFor(species.id, species.difficulty, species.taxon).wallaceaSide;
    const sunda = next.filter((species) => sideOf(species) === "sunda").length;
    const east = next.filter((species) => sideOf(species) === "wallacea" || sideOf(species) === "sahul").length;
    if (sunda < 2) swapIn((species) => sideOf(species) === "sunda");
    if (next.filter((species) => sideOf(species) === "sunda").length < 2) {
      swapIn((species) => sideOf(species) === "sunda");
    }
    if (east < 2) swapIn((species) => sideOf(species) === "wallacea" || sideOf(species) === "sahul");
    if (next.filter((species) => sideOf(species) === "wallacea" || sideOf(species) === "sahul").length < 2) {
      swapIn((species) => sideOf(species) === "wallacea" || sideOf(species) === "sahul");
    }
  }

  if (slug === "rainforest-canopy") {
    const blocks = new Set(
      next
        .map((species) => packMetaFor(species.id, species.difficulty, species.taxon).rainforestBlock)
        .filter(Boolean),
    );
    while (blocks.size < 3) {
      const candidate = unused().find((species) => {
        const block = packMetaFor(species.id, species.difficulty, species.taxon).rainforestBlock;
        return Boolean(block && !blocks.has(block));
      });
      if (!candidate) break;
      const counts = new Map<string, number>();
      for (const species of next) {
        const block = packMetaFor(species.id, species.difficulty, species.taxon).rainforestBlock;
        if (block) counts.set(block, (counts.get(block) ?? 0) + 1);
      }
      const replaceAt = next.findIndex((species) => {
        const block = packMetaFor(species.id, species.difficulty, species.taxon).rainforestBlock;
        return !block || (counts.get(block) ?? 0) > 1;
      });
      if (replaceAt < 0) break;
      next[replaceAt] = candidate;
      blocks.clear();
      for (const species of next) {
        const block = packMetaFor(species.id, species.difficulty, species.taxon).rainforestBlock;
        if (block) blocks.add(block);
      }
    }
  }

  if (slug === "earth-forces") {
    const drivers = () => new Set(next.map((species) => driverForSpecies(species).driverId));
    while (drivers().size < 3) {
      const have = drivers();
      const replacement = unused().find((species) => !have.has(driverForSpecies(species).driverId));
      if (!replacement) break;
      const counts = new Map<string, number>();
      for (const species of next) {
        const id = driverForSpecies(species).driverId;
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      const replaceAt = next.findIndex((species) => (counts.get(driverForSpecies(species).driverId) ?? 0) > 1);
      if (replaceAt < 0) break;
      next[replaceAt] = replacement;
    }
  }

  if (slug === "birdsong-masters") {
    for (let i = 1; i < next.length; i++) {
      const prev = getBirdCallProfile(next[i - 1]!.id, next[i - 1]!.fieldNote.family).callType;
      const current = getBirdCallProfile(next[i]!.id, next[i]!.fieldNote.family).callType;
      if (prev !== current) continue;
      const replacement = unused().find(
        (species) => getBirdCallProfile(species.id, species.fieldNote.family).callType !== prev,
      );
      if (replacement) next[i] = replacement;
    }
  }

  void rng;
  return next;
}

export function selectPackRounds(opts: {
  pack: PracticePack;
  corpus: Species[];
  dateISO: string;
  attempt?: number;
  nonce?: number;
  excludeSpeciesIds?: string[];
}): PackSession {
  const attempt = opts.attempt ?? 0;
  const nonce = opts.nonce ?? 0;
  if (attempt === 0 && nonce === 0) {
    const published = publishedPackIds(opts.dateISO, opts.pack.slug);
    if (published) {
      return {
        slug: opts.pack.slug,
        dateISO: opts.dateISO,
        seed: packSeed(opts.pack.slug, opts.dateISO, attempt, nonce),
        attempt,
        nonce,
        speciesIds: published as PackSession["speciesIds"],
        multipliers: [1, 1, 2, 3, 3],
      };
    }
    if (opts.dateISO >= LIVE_SCHEDULE_START) {
      const scheduled = selectScheduledPackIds(opts.corpus, opts.dateISO, opts.pack.slug);
      if (scheduled.length === 5) {
        return {
          slug: opts.pack.slug,
          dateISO: opts.dateISO,
          seed: packSeed(opts.pack.slug, opts.dateISO, attempt, nonce),
          attempt,
          nonce,
          speciesIds: scheduled as PackSession["speciesIds"],
          multipliers: [1, 1, 2, 3, 3],
        };
      }
    }
  }
  let pool = packPool(opts.pack, opts.corpus);
  const excluded = opts.excludeSpeciesIds ?? [];
  if (excluded.length > 0) {
    const filtered = pool.filter((species) => !excluded.includes(species.id));
    if (filtered.length >= 7) pool = filtered;
  }
  if (pool.length < 5) {
    throw new Error(`Pack ${opts.pack.slug} does not have enough species`);
  }

  const seed = packSeed(opts.pack.slug, opts.dateISO, attempt, nonce);
  const rng = mulberry32(seed);
  const tiers: Record<1 | 2 | 3, Species[]> = {
    1: shuffle(pool.filter((species) => tierOf(species) === 1), rng),
    2: shuffle(pool.filter((species) => tierOf(species) === 2), rng),
    3: shuffle(pool.filter((species) => tierOf(species) === 3), rng),
  };
  const used = new Set<string>();
  const slots: Array<1 | 2 | 3> = [1, 1, 2, 3, 3];
  const chosen: Species[] = [];
  for (const slot of slots) {
    const species = takeFrom(tiers, slot, used);
    if (!species) throw new Error(`Unable to fill pack ${opts.pack.slug}`);
    chosen.push(species);
    used.add(species.id);
  }
  const diversified = applyDiversity(opts.pack.slug, chosen, pool, rng);
  const ids = diversified.map((species) => species.id);
  if (new Set(ids).size !== 5) {
    throw new Error(`Pack ${opts.pack.slug} produced duplicate species`);
  }
  return {
    slug: opts.pack.slug,
    dateISO: opts.dateISO,
    seed,
    attempt,
    nonce,
    speciesIds: ids as PackSession["speciesIds"],
    multipliers: [1, 1, 2, 3, 3],
  };
}

export function nextPackSlug(current: PackSlug, completedToday: PackSlug[]): PackSlug {
  const start = PRACTICE_PACKS.findIndex((pack) => pack.slug === current);
  for (let offset = 1; offset <= PRACTICE_PACKS.length; offset++) {
    const pack = PRACTICE_PACKS[(start + offset) % PRACTICE_PACKS.length] as PracticePack;
    if (!completedToday.includes(pack.slug)) return pack.slug;
  }
  return PRACTICE_PACKS[(start + 1) % PRACTICE_PACKS.length]!.slug;
}
