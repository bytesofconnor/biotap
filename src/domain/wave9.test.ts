import { describe, expect, it } from "vitest";
import {
  GROUP_MAX_MEMBERS,
  canJoinGroup,
  generateInviteCode,
  groupNamesMatch,
  isValidInviteCode,
} from "./groups";
import {
  MIN_PERCENTILE_SAMPLE,
  computePercentile,
  computePercentileFromScores,
  emptyHistogram,
  recordScoreInHistogram,
} from "./percentile";

describe("daily percentile and private groups", () => {
  it("computes Better-than percentiles only after the sample is dense enough", () => {
    const thin = [400, 500, 600];
    expect(computePercentileFromScores(700, thin)).toBeNull();

    const scores = [200, 300, 400, 500, 600, 700, 800, 900];
    expect(scores.length).toBeGreaterThanOrEqual(MIN_PERCENTILE_SAMPLE);
    expect(computePercentileFromScores(700, scores)).toBe(63);

    let buckets = emptyHistogram();
    for (const score of scores) buckets = recordScoreInHistogram(buckets, score);
    expect(computePercentile(700, buckets)).toBe(63);
    expect(computePercentile(100, emptyHistogram())).toBeNull();
  });

  it("generates invite codes and enforces the 20-member cap", () => {
    const code = generateInviteCode(() => 0.1);
    expect(code).toHaveLength(8);
    expect(isValidInviteCode(code)).toBe(true);
    expect(isValidInviteCode("nope")).toBe(false);
    expect(canJoinGroup(19)).toBe(true);
    expect(canJoinGroup(GROUP_MAX_MEMBERS)).toBe(false);
    expect(groupNamesMatch("ccc", " CCC ")).toBe(true);
    expect(groupNamesMatch("ccc", "Field Crew")).toBe(false);
  });
});
