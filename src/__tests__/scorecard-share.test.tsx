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

vi.mock("@/lib/shareCard", async () => {
  const actual = await vi.importActual<typeof import("@/lib/shareCard")>("@/lib/shareCard");
  return {
    ...actual,
    renderShareCardPng: vi.fn(async () => new Blob(["png-bytes".repeat(2000)], { type: "image/png" })),
    downloadShareCard: vi.fn(),
  };
});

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
    expect(preview).toHaveTextContent("BioTap #358 · 364/1000");
    expect(preview).toHaveTextContent("🟩🟨🟧⬛🟩");
    expect(preview.textContent).not.toContain(SPECIES_CATALOG[0]!.commonName);

    await user.click(screen.getByTestId("copy-score"));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("BioTap #358 · 364/1000"));
    expect(screen.getByTestId("copy-score")).toHaveTextContent("Copied!");
    expect(onToast).toHaveBeenCalledWith("Copied!");
  });

  it("shares plain text without a PNG file payload", async () => {
    const user = userEvent.setup();
    const share = vi.fn(async (data?: ShareData) => data);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    render(
      <ScoreCard
        result={sampleResult()}
        onInspect={() => undefined}
        onToast={() => undefined}
        onClose={() => undefined}
      />,
    );

    await user.click(screen.getByTestId("share-score"));
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(share).toHaveBeenCalledWith({ text: expect.stringContaining("BioTap #358 · 364/1000") });
    expect(share.mock.calls[0]?.[0]).not.toHaveProperty("files");
    expect(screen.getByRole("button", { name: "Save image" })).toBeVisible();
  });
});
