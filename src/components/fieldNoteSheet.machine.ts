export type SheetDetent = "mini" | "peek" | "expanded";

export type SheetState = "hidden" | SheetDetent | "dragging" | "settling";

export type SheetEvent =
  | { type: "REVEAL"; preferPeek: boolean }
  | { type: "NEXT_ROUND" }
  | { type: "POINTER_DOWN"; zone: "handle" | "peek" | "body" | "mini"; scrollTop: number }
  | { type: "POINTER_MOVE"; dy: number; dx: number; scrollTop: number }
  | {
      type: "POINTER_UP";
      /** Sheet height in px at release (expandedHeight - translateY). */
      height: number;
      /** Vertical velocity in px/ms; positive = dragging down (collapsing). */
      velocity: number;
      detents: { mini: number; peek: number; expanded: number };
    }
  | { type: "POINTER_CANCEL" }
  | { type: "TAP_MINI" }
  | { type: "TAP_PEEK" }
  | { type: "TAP_EXPAND" }
  | { type: "TAP_HANDLE" };

export type SheetMachine = {
  state: SheetState;
  from: SheetDetent | null;
  dragArmed: boolean;
};

export const INITIAL_SHEET: SheetMachine = { state: "hidden", from: null, dragArmed: false };

/** Settled heights for the three mobile detents (px). Expanded scales with viewport. */
export function sheetDetentHeights(viewportHeight: number): {
  mini: number;
  peek: number;
  expanded: number;
} {
  const vh = Math.max(480, viewportHeight || 844);
  return {
    mini: 72,
    /** Tall enough for handle + compact callout + score/Expand/Next row without clipping. */
    peek: 180,
    expanded: Math.round(Math.min(vh * 0.6, Math.max(vh * 0.55, 420))),
  };
}

export function isSheetDetent(state: SheetState): state is SheetDetent {
  return state === "mini" || state === "peek" || state === "expanded";
}

export function snapSheetDetent(
  height: number,
  velocity: number,
  detents: { mini: number; peek: number; expanded: number },
  from: SheetDetent,
): SheetDetent {
  const { mini, peek, expanded } = detents;
  // Strong flick preference before nearest-detent.
  if (velocity > 0.55) {
    if (from === "expanded") return "peek";
    if (from === "peek") return "mini";
    return "mini";
  }
  if (velocity < -0.55) {
    if (from === "mini") return "peek";
    if (from === "peek") return "expanded";
    return "expanded";
  }

  const midMiniPeek = (mini + peek) / 2;
  const midPeekExpanded = (peek + expanded) / 2;
  if (height <= midMiniPeek) return "mini";
  if (height <= midPeekExpanded) return "peek";
  return "expanded";
}

function stepHandle(from: SheetDetent): SheetDetent {
  if (from === "mini") return "peek";
  if (from === "peek") return "expanded";
  return "peek";
}

export function reduceSheet(machine: SheetMachine, event: SheetEvent): SheetMachine {
  switch (event.type) {
    case "REVEAL":
      return { state: event.preferPeek ? "peek" : "expanded", from: null, dragArmed: false };
    case "NEXT_ROUND":
      return { state: "hidden", from: null, dragArmed: false };
    case "TAP_MINI":
      return { state: "mini", from: null, dragArmed: false };
    case "TAP_PEEK":
      return { state: "peek", from: null, dragArmed: false };
    case "TAP_EXPAND":
      return { state: "expanded", from: null, dragArmed: false };
    case "TAP_HANDLE":
      if (!isSheetDetent(machine.state)) return machine;
      return { state: stepHandle(machine.state), from: null, dragArmed: false };
    case "POINTER_DOWN":
      if (!isSheetDetent(machine.state)) return machine;
      if (event.zone === "body" && event.scrollTop > 0) return machine;
      if (event.zone === "body" && machine.state !== "expanded") return machine;
      return { state: "dragging", from: machine.state, dragArmed: event.zone !== "body" };
    case "POINTER_MOVE":
      if (machine.state !== "dragging" || !machine.from) return machine;
      if (!machine.dragArmed) {
        if (event.scrollTop > 0) return { state: machine.from, from: null, dragArmed: false };
        if (Math.abs(event.dy) < 8 && Math.abs(event.dx) < 8) return machine;
        if (Math.abs(event.dx) > Math.abs(event.dy) * 1.2) {
          return { state: machine.from, from: null, dragArmed: false };
        }
        // Allow drag in both directions once past the deadzone.
        return { ...machine, dragArmed: true };
      }
      return machine;
    case "POINTER_UP": {
      if (machine.state !== "dragging" || !machine.from) return machine;
      if (Math.abs(event.height - event.detents[machine.from]) < 6 && Math.abs(event.velocity) < 0.15) {
        // Tiny movement: treat as tap — step handle from the start detent.
        return { state: stepHandle(machine.from), from: null, dragArmed: false };
      }
      const next = snapSheetDetent(event.height, event.velocity, event.detents, machine.from);
      return { state: next, from: null, dragArmed: false };
    }
    case "POINTER_CANCEL":
      if (machine.state === "dragging" && machine.from) {
        return { state: machine.from, from: null, dragArmed: false };
      }
      return machine;
    default:
      return machine;
  }
}
