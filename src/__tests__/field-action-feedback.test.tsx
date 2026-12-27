import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FieldActionButton } from "@/components/field/FieldActionButton";
import { FieldConfirmDialog } from "@/components/field/FieldConfirmDialog";
import { FieldToastProvider, useFieldToast } from "@/components/field/fieldToast";

function ToastProbe() {
  const { showToast } = useFieldToast();
  return (
    <button type="button" onClick={() => showToast({ message: "Invite link copied", tone: "copy" })}>
      Copy
    </button>
  );
}

describe("Field Atlas action feedback", () => {
  it("announces a branded toast that survives as a live status", async () => {
    const user = userEvent.setup();
    render(
      <FieldToastProvider>
        <ToastProbe />
      </FieldToastProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Copy" }));
    const toast = await screen.findByTestId("field-toast");
    expect(toast).toHaveAttribute("role", "status");
    expect(toast).toHaveTextContent("Invite link copied");
    expect(toast).toHaveAttribute("data-tone", "copy");

    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));
    await waitFor(() => expect(screen.queryByTestId("field-toast")).not.toBeInTheDocument());
  });

  it("runs an action through pending and success labels", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn(async () => undefined);
    render(
      <FieldActionButton idleLabel="Save group" pendingLabel="Saving…" successLabel="Saved" onAction={onAction} />,
    );

    await user.click(screen.getByRole("button", { name: "Save group" }));
    await waitFor(() => expect(onAction).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole("button", { name: "Saved" })).toBeInTheDocument();
  });

  it("keeps a destructive confirm open until the action finishes", async () => {
    const user = userEvent.setup();
    let resolveConfirm: (() => void) | undefined;
    const onConfirm = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );
    const onClose = vi.fn();

    render(
      <FieldConfirmDialog
        open
        title="Delete this group?"
        description="This cannot be undone from the old invite link."
        confirmLabel="Delete this group"
        tone="destructive"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    const confirm = screen.getByRole("button", { name: "Delete this group" });
    expect(confirm.className).toContain("field-action-btn-destructive");
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    resolveConfirm?.();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});
