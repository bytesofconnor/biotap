import { describe, expect, it } from "vitest";
import { getSpecies, REALM_LOOKUP } from "@/data";
import { getVerifiedBirdAudio } from "@/data/verifiedBirdAudio";
import { creditLeaksLocation, fieldRecordingCreditForReveal, maskedFieldRecordingCredit } from "@/lib/birdCredit";
import { habitatElevationHint } from "./hints";
import { sampleGroupPeerRuns, visibleGroupPins } from "./groupPins";
import { scoreGuess } from "./scoring";
import { multiplierMathCopy } from "./reveal-copy";

describe("Wave 10 birds spoiler, hints, and group pins", () => {
  it("masks recording location until reveal and restores the full credit line after", () => {
    const wrybill = getVerifiedBirdAudio("wrybill");
    expect(wrybill?.location).toContain("New Zealand");
    const masked = fieldRecordingCreditForReveal("wrybill", false, wrybill?.creditLine);
    const revealed = fieldRecordingCreditForReveal("wrybill", true, wrybill?.creditLine);
    expect(masked).toBe(maskedFieldRecordingCredit({ recordist: wrybill?.recordist, license: wrybill?.license }));
    expect(masked).not.toContain("New Zealand");
    expect(creditLeaksLocation(masked ?? "", wrybill?.location)).toBe(false);
    expect(revealed).toBe(wrybill?.creditLine);
    expect(revealed).toContain("New Zealand");
  });

  it("deducts progressive hint penalties after the multiplier and floors at 0", () => {
    const snowLeopard = getSpecies("snow-leopard");
    const none = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 2,
      realms: REALM_LOOKUP,
    });
    const one = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 2,
      usedDeductionHints: 1,
      realms: REALM_LOOKUP,
    });
    const two = scoreGuess({
      tap: snowLeopard.centroid,
      species: snowLeopard,
      multiplier: 2,
      usedDeductionHints: 2,
      realms: REALM_LOOKUP,
    });
    expect(none.points).toBe(200);
    expect(one.points).toBe(190);
    expect(two.points).toBe(175);
    expect(multiplierMathCopy(88, 2, 166, 10)).toBe("88% × 2 − 10 hint pts = +166 pts");
    expect(multiplierMathCopy(88, 2, 151, 25)).toBe("88% × 2 − 25 hint pts = +151 pts");

    const floored = scoreGuess({
      tap: { lng: 0, lat: 0 },
      species: snowLeopard,
      multiplier: 1,
      usedDeductionHints: 2,
      realms: REALM_LOOKUP,
    });
    expect(floored.points).toBeGreaterThanOrEqual(0);
  });

  it("hides groupmate pins until the current round is revealed", () => {
    const peers = sampleGroupPeerRuns({ lng: 170, lat: -43 }, 5);
    expect(visibleGroupPins({ revealed: false, roundIndex: 0, peers })).toEqual([]);
    const pins = visibleGroupPins({ revealed: true, roundIndex: 0, peers });
    expect(pins).toHaveLength(3);
    expect(pins[0]?.initials).toBe("MC");
    expect(visibleGroupPins({ revealed: true, roundIndex: 4, peers })).toHaveLength(3);
  });

  it("keeps habitat hints free of country and realm names", () => {
    const hint = habitatElevationHint(getSpecies("wrybill"));
    expect(hint.toLowerCase()).not.toContain("new zealand");
    expect(hint.toLowerCase()).not.toContain("australasian");
  });
});
