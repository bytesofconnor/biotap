"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/atlas/fieldGuideCopy";
import { sheetDragOffset, shouldDismissAtlasSheet } from "@/lib/atlas/sheetDismiss";

type Props = {
  onDismiss: () => void;
  children: ReactNode;
  className?: string;
  testId?: string;
};

function sheetFrom(node: HTMLElement): HTMLElement | null {
  return node.closest("[role='dialog']");
}

export function AtlasSheetDismiss({ onDismiss, children, className, testId }: Props) {
  const draggedRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastY: number;
    lastAt: number;
    velocityY: number;
  } | null>(null);

  const setDragY = (sheet: HTMLElement | null, dy: number, dragging: boolean) => {
    if (!sheet) return;
    sheet.style.setProperty("--sheet-drag-y", `${sheetDragOffset(dy)}px`);
    sheet.classList.toggle("is-sheet-dragging", dragging);
    if (!dragging) sheet.style.removeProperty("--sheet-drag-y");
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    draggedRef.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      lastAt: event.timeStamp,
      velocityY: 0,
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dt = Math.max(1, event.timeStamp - drag.lastAt);
    drag.velocityY = (event.clientY - drag.lastY) / dt;
    drag.lastY = event.clientY;
    drag.lastAt = event.timeStamp;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(event.clientX - drag.startX, dy) > 8) {
      draggedRef.current = true;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }
    if (prefersReducedMotion()) return;
    setDragY(sheetFrom(event.currentTarget), dy, true);
  };

  const finish = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const sheet = sheetFrom(event.currentTarget);
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    setDragY(sheet, 0, false);
    if (shouldDismissAtlasSheet({ dx, dy, velocityY: drag.velocityY })) {
      draggedRef.current = true;
      onDismiss();
    }
  };

  return (
    <div
      data-testid={testId}
      className={`atlas-sheet-dismiss ${className ?? ""}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onClickCapture={(event) => {
        if (!draggedRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        draggedRef.current = false;
      }}
    >
      {children}
    </div>
  );
}
