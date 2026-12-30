"use client";

import { ExpeditionCompassMark } from "@/components/art/FieldJournalMarks";

type Props = {
  visible: boolean;
  closing: boolean;
};

export function SignOutTransition({ visible, closing }: Props) {
  if (!visible) return null;

  return (
    <div
      className="sign-out-transition"
      data-testid="sign-out-transition"
      data-phase={closing ? "closed" : "signing-out"}
      role="status"
      aria-live="polite"
      aria-label={closing ? "Field log closed" : "Signing out"}
    >
      <div className="sign-out-transition-seal">
        <ExpeditionCompassMark size={54} />
      </div>
      <p className="sign-out-transition-copy">{closing ? "Field log closed" : "Signing out..."}</p>
    </div>
  );
}
