import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ShareArtifactSheet } from "@/components/ShareArtifactSheet";

describe("ShareArtifactSheet", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["png-bytes".repeat(200)], { type: "image/png" }),
      })),
    );
  });

  it("renders the live preview and three share actions", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(
      <ShareArtifactSheet
        open
        onClose={() => undefined}
        imageUrl="/api/share-card/dossier?name=Naturalist"
        filename="wallacea-dossier.png"
        shareTitle="Wallacea Field Dossier"
        shareText={"WALLACEA · FIELD DOSSIER\nNaturalist"}
      />,
    );

    expect(screen.getByRole("heading", { name: "Share field card" })).toBeVisible();
    expect(screen.getByTestId("share-artifact-preview")).toHaveAttribute(
      "src",
      "/api/share-card/dossier?name=Naturalist",
    );
    expect(screen.getByTestId("share-artifact-share")).toHaveClass("cursor-pointer");
    await waitFor(() => expect(screen.getByTestId("share-artifact-share")).toBeEnabled());
    await user.click(screen.getByTestId("share-artifact-copy"));
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(screen.getByTestId("share-artifact-copy")).toHaveTextContent("Copied!");
  });

  it("shares the prefetched PNG file from the click handler", async () => {
    const user = userEvent.setup();
    const share = vi.fn<(data?: ShareData) => Promise<void>>(async () => undefined);
    const canShare = vi.fn(() => true);
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: canShare });

    render(
      <ShareArtifactSheet
        open
        onClose={() => undefined}
        imageUrl="/api/share-card/result?mode=daily"
        filename="wallacea-daily.png"
        shareTitle="Wallacea Daily"
        shareText={"WALLACEA · DAILY #18"}
      />,
    );

    await waitFor(() => expect(screen.getByTestId("share-artifact-share")).toBeEnabled());
    await user.click(screen.getByTestId("share-artifact-share"));
    expect(share).toHaveBeenCalledTimes(1);
    const payload = share.mock.calls[0]?.[0];
    expect(payload?.files).toHaveLength(1);
    expect(payload?.files?.[0]?.name).toBe("wallacea-daily.png");
    expect(payload?.files?.[0]?.type).toBe("image/png");
  });
});
