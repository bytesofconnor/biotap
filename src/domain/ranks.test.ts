import { describe, expect, it } from "vitest";
import { SCORE_RANKS, nextScoreRank, rankForScore } from "./ranks";

describe("score ranks", () => {
  it("maps the five naturalist bands and keeps a field tip on each", () => {
    expect(rankForScore(0).title).toBe("Trail Scribe");
    expect(rankForScore(399).title).toBe("Trail Scribe");
    expect(rankForScore(400).title).toBe("Ridge Scout");
    expect(rankForScore(599).title).toBe("Ridge Scout");
    expect(rankForScore(600).title).toBe("Habitat Reader");
    expect(rankForScore(799).title).toBe("Habitat Reader");
    expect(rankForScore(800).title).toBe("Field Naturalist");
    expect(rankForScore(929).title).toBe("Field Naturalist");
    expect(rankForScore(930).title).toBe("Chief Naturalist");
    expect(rankForScore(1000).title).toBe("Chief Naturalist");
    expect(SCORE_RANKS.every((rank) => rank.tip.length > 24)).toBe(true);
  });

  it("advances toward the next rank until Chief Naturalist", () => {
    expect(nextScoreRank(842)?.title).toBe("Chief Naturalist");
    expect(nextScoreRank(960)).toBeNull();
  });
});
