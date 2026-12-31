import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ScoreCard } from "@/components/ScoreCard";
import { SPECIES_CATALOG } from "@/data";
import type { RunResult } from "@/domain/types";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

function sampleResult(): RunResult {
  const ids = SPECIES_CATALOG.slice(0, 5).map((species) => species.id);
  const percents = [100, 82, 55, 20, 96];
  return {
    id: "daily-done",
    date: "2026-12-22",
    mode: "daily",
    puzzleNumber: 358,
    guesses: ids.map((speciesId, index) => ({
      speciesId,
      tap: { lng: 0, lat: 0 },
      usedPhotoHint: false,
      distanceKm: 100,
      insideRange: false,
      tappedRealm: null,
      baseScore: percents[index]!,
      multiplier: 1,
      points: percents[index]!,
      percent: percents[index]!,
    })),
    totalScore: 364,
    maxScore: 1000,
    perfects: 2,
    completedAt: "2026-12-22T00:00:00.000Z",
  };
}

describe("scorecard text share", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["png-bytes".repeat(200)], { type: "image/png" }),
      })),
    );
  });

  it("previews spoiler-free share text and copies it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const onToast = vi.fn();
    render(
      <ScoreCard result={sampleResult()} onInspect={() => undefined} onToast={onToast} onClose={() => undefined} />,
    );

    const preview = await screen.findByTestId("share-text-preview");
    expect(preview).toHaveTextContent("WALLACEA · DAILY #358");
    expect(preview).toHaveTextContent("364 / 1,000");
    expect(preview).toHaveTextContent("100 km");
    expect(preview.textContent).not.toContain(SPECIES_CATALOG[0]!.commonName);

    await user.click(screen.getByTestId("copy-score"));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("WALLACEA · DAILY #358"));
    expect(screen.getByTestId("copy-score")).toHaveTextContent("Copied!");
    expect(onToast).toHaveBeenCalledWith("Copied!");
  });

  it("opens the share artifact sheet with a live PNG preview", async () => {
    const user = userEvent.setup();
    render(
      <ScoreCard
        result={sampleResult()}
        onInspect={() => undefined}
        onToast={() => undefined}
        onClose={() => undefined}
      />,
    );

    await user.click(screen.getByTestId("share-score"));
    expect(await screen.findByRole("heading", { name: "Share expedition dispatch" })).toBeVisible();
    expect(screen.getByTestId("share-artifact-preview")).toHaveAttribute(
      "src",
      expect.stringContaining("/api/share-card/result"),
    );
    expect(screen.getByTestId("share-artifact-share")).toHaveTextContent("Share Card");
    expect(screen.getByTestId("share-artifact-save")).toHaveTextContent("Save Photo");
    expect(screen.getByTestId("share-artifact-copy")).toHaveTextContent("Copy Score");
    expect(screen.getByRole("button", { name: "Save image" })).toBeVisible();
  });
});
