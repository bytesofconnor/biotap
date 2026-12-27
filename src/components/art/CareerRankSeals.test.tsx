import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CAREER_RANK_SEAL_IDS, CareerRankSeal } from "./CareerRankSeals";
import { ExpeditionCompassMark, SpeciesLoupeMark, StreakLanternMark } from "./FieldJournalMarks";
import { careerRankSealId } from "./artIds";

describe("CareerRankSeal", () => {
  it("renders all 6 career rank medallions", () => {
    expect(CAREER_RANK_SEAL_IDS).toHaveLength(6);
    for (const rankId of CAREER_RANK_SEAL_IDS) {
      const { container, unmount } = render(<CareerRankSeal rankId={rankId} title={rankId} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("maps every career rank id onto a unique seal", () => {
    expect(careerRankSealId("ridge-walker")).toBe("ridge-walker");
    expect(careerRankSealId("canopy-reader")).toBe("canopy-reader");
    expect(careerRankSealId("range-mapper")).toBe("range-mapper");
    expect(careerRankSealId("realm-naturalist")).toBe("realm-naturalist");
    expect(careerRankSealId("field-naturalist")).toBe("field-naturalist");
  });
});

describe("FieldJournalMarks", () => {
  it("renders the three profile stat marks", () => {
    const { container } = render(
      <>
        <StreakLanternMark title="Streak lantern" />
        <SpeciesLoupeMark title="Species loupe" />
        <ExpeditionCompassMark title="Expedition compass" />
      </>,
    );
    expect(container.querySelectorAll("svg")).toHaveLength(3);
  });
});
