import { describe, expect, it } from "vitest";
import { DEFAULT_FIELD_DOSSIER } from "@/domain/fieldDossier";
import {
  listSignatureSpeciesChoices,
  pickDefaultSignatureSpeciesId,
  resolveProfileAvatar,
} from "./signatureSpecies";

describe("signature species avatar resolution", () => {
  it("defaults to Snow Leopard when the atlas has no 3D finds", () => {
    expect(pickDefaultSignatureSpeciesId([])).toBe("snow-leopard");
    expect(resolveProfileAvatar(DEFAULT_FIELD_DOSSIER, [])).toEqual({
      mode: "species",
      speciesId: "snow-leopard",
    });
  });

  it("falls back to a classic emblem when the player chooses one", () => {
    expect(resolveProfileAvatar({ ...DEFAULT_FIELD_DOSSIER, avatarMode: "emblem" }, [])).toEqual({
      mode: "emblem",
      speciesId: null,
    });
  });

  it("lists available 3D species for the dossier picker", () => {
    const choices = listSignatureSpeciesChoices([]);
    expect(choices.some((choice) => choice.id === "snow-leopard")).toBe(true);
    expect(choices.length).toBeGreaterThan(20);
  });
});
