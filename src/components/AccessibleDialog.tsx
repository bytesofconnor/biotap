"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  children: ReactNode;
  className?: string;
  closeOnBackdrop?: boolean;
  mobileFullscreen?: boolean;
  overlayClassName?: string;
  overlayShown?: boolean;
};

export function AccessibleDialog({
  open,
  onClose,
  labelledBy,
  describedBy,
  children,
  className,
  closeOnBackdrop = true,
  mobileFullscreen = false,
  overlayClassName,
  overlayShown,
}: Props) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const titleFallback = useId();

  useEffect(() => {
    if (!open) return;
    restoreRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = dialogRef.current;
    const focusables = () =>
      [...(node?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter(
        (el) => !el.hasAttribute("disabled") && el.tabIndex !== -1,
      );
    const initial = focusables()[0] ?? node;
    initial?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !node) return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      restoreRef.current?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      data-shown={overlayShown === undefined ? undefined : overlayShown ? "true" : "false"}
      className={`${
        mobileFullscreen
          ? "fixed inset-0 z-[80] flex max-h-[100dvh] items-stretch justify-center overflow-y-auto overscroll-contain p-0 md:items-center md:p-6"
          : "fixed inset-0 z-[80] flex max-h-[100dvh] items-end justify-center overflow-y-auto overscroll-contain p-[max(12px,env(safe-area-inset-top))] pb-[max(12px,env(safe-area-inset-bottom))] sm:items-center sm:p-4"
      } ${overlayClassName ?? "bg-[var(--surface-backdrop)]"}`}
    >
      {closeOnBackdrop && (
        <div className="absolute inset-0 cursor-pointer" aria-hidden="true" onClick={onClose} />
      )}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy || titleFallback}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={className}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
