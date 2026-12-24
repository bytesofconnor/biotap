import { describe, expect, it } from "vitest";
import { multiplierMathCopy, naturalistOneLiner, revealTakeaway, shareEmojiForPercent, speciesHabitatHook } from "./reveal-copy";

describe("reveal copy", () => {
  it("matches accuracy bands to naturalist one-liners", () => {
    expect(naturalistOneLiner(100)).toBe("Field-journal perfection — right inside the native range.");
    expect(naturalistOneLiner(92)).toBe("Field-journal perfection — right inside the native range.");
    expect(naturalistOneLiner(74)).toBe("Sharp ecological eye — practically in the canopy.");
    expect(naturalistOneLiner(50)).toBe("Warm biome instincts — a quick ridge hop away.");
    expect(naturalistOneLiner(30)).toBe("Right realm, different niche — check the Earth Forces.");
    expect(naturalistOneLiner(12)).toBe("A long expedition — read the habitat clues in the Field Note.");
  });

  it("formats multiplier math", () => {
    expect(multiplierMathCopy(84, 2, 168)).toBe("84% × 2 = +168 pts");
    expect(multiplierMathCopy(88, 2, 166, 10)).toBe("88% × 2 − 10 hint pts = +166 pts");
    expect(multiplierMathCopy(88, 2, 151, 25)).toBe("88% × 2 − 25 hint pts = +151 pts");
  });

  it("keeps reveal takeaways to a punchy one or two sentences", () => {
    expect(revealTakeaway("Cardinals thrive in eastern thickets. They also use suburbs.")).toBe(
      "Cardinals thrive in eastern thickets. They also use suburbs.",
    );
    expect(
      revealTakeaway(
        "The olm is a pale salamander. It lives in flooded caves. Extra textbook detail stays in the Field Note.",
      ),
    ).toBe("The olm is a pale salamander. It lives in flooded caves.");
    expect(
      revealTakeaway(
        "A very long first sentence that used to be chopped with an ellipsis because it ran well past one hundred sixty-eight characters of field-journal prose about a species.",
      ),
    ).not.toMatch(/…/);
  });

  it("picks the verified habitat sentence for whale shark, not the size sentence", () => {
    expect(
      speciesHabitatHook(
        "The whale shark is the largest living fish, a filter feeder that strains plankton and small fish from the water. It lives in tropical and warm temperate seas worldwide and gathers where food is concentrated, such as off Western Australia, the Yucatán, the Galápagos, and the Philippines.",
      ),
    ).toMatch(/tropical and warm temperate seas/);
  });

  it("picks the verified habitat sentence for goitered gazelle", () => {
    expect(
      speciesHabitatHook(
        "The goitered gazelle is named for the swelling on the male's throat that enlarges during the rut. It ranges across the arid and semi-arid lands of Central Asia, from the Caucasus and Iran through Kazakhstan to Mongolia and western China.",
      ),
    ).toMatch(/arid and semi-arid lands of Central Asia/);
  });


  it("maps compact share emoji by accuracy", () => {
    expect(shareEmojiForPercent(100)).toBe("🎯");
    expect(shareEmojiForPercent(92)).toBe("🌿");
    expect(shareEmojiForPercent(78)).toBe("🧭");
    expect(shareEmojiForPercent(64)).toBe("🗺️");
  });
});
