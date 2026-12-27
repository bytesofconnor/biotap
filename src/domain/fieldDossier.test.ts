import { describe, expect, it } from "vitest";
import { sanitizeFieldDossier, validateFieldDossierPatch } from "@/domain/fieldDossier";
import { validateGroupDescription, validateGroupName } from "@/domain/groups";

describe("field dossier sanitization", () => {
  it("strips emails, trims names, and clamps bios", () => {
    expect(sanitizeFieldDossier({ displayName: "  Ridge   Walker  " }).displayName).toBe("Ridge Walker");
    expect(sanitizeFieldDossier({ displayName: "birder@example.com" }).displayName).toBe("Naturalist");
    expect(sanitizeFieldDossier({ bio: "x".repeat(200) }).bio).toHaveLength(140);
    expect(sanitizeFieldDossier({ homeRealm: "Moon" as never, favoriteTaxon: "Fungi" as never }).homeRealm).toBe("");
  });

  it("rejects overlong bios and unknown emblems", () => {
    expect(() => validateFieldDossierPatch({ bio: "y".repeat(141) })).toThrow(/140/);
    expect(() => validateFieldDossierPatch({ avatarEmblem: "dragon" })).toThrow(/Field Emblem/);
  });

  it("defaults to a Signature Species and rejects unknown avatar modes", () => {
    expect(sanitizeFieldDossier({}).avatarMode).toBe("species");
    expect(sanitizeFieldDossier({}).signatureSpeciesId).toBe("snow-leopard");
    expect(sanitizeFieldDossier({ avatarMode: "emblem", signatureSpeciesId: "red-panda" }).avatarMode).toBe("emblem");
    expect(() => validateFieldDossierPatch({ avatarMode: "photo" })).toThrow(/Signature Species/);
    expect(() => validateFieldDossierPatch({ signatureSpeciesId: "Not A Species" })).toThrow(/Signature Species/);
  });
});

describe("group CRUD validation", () => {
  it("requires a name and caps mottos", () => {
    expect(() => validateGroupName("   ")).toThrow("Enter a group name.");
    expect(validateGroupName("  Dawn Chorus ")).toBe("Dawn Chorus");
    expect(() => validateGroupDescription("m".repeat(121))).toThrow(/120/);
    expect(validateGroupDescription("  Look up  ")).toBe("Look up");
  });
});
