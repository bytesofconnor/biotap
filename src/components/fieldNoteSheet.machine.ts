export type SheetDetent = "peek" | "expanded";

export type SheetState = "hidden" | SheetDetent | "dragging" | "settling";

export type SheetEvent =
  | { type: "REVEAL"; preferPeek: boolean }
  | { type: "NEXT_ROUND" }
  | { type: "POINTER_DOWN"; zone: "handle" | "peek" | "body"; scrollTop: number }
  | { type: "POINTER_MOVE"; dy: number; dx: number; scrollTop: number }
  | {
      type: "POINTER_UP";
      height: number;
      velocity: number;
      detents: { peek: number; expanded: number };
    }
  | { type: "POINTER_CANCEL" }
  | { type: "TAP_PEEK" }
  | { type: "TAP_EXPAND" }
  | { type: "TAP_HANDLE" };

export type SheetMachine = {
  state: SheetState;
  from: SheetDetent | null;
  dragArmed: boolean;
};

export const INITIAL_SHEET: SheetMachine = { state: "hidden", from: null, dragArmed: false };

/** Settled heights for the two mobile detents (px). Expanded is a tall reading sheet. */
export function sheetDetentHeights(viewportHeight: number): {
  peek: number;
  expanded: number;
} {
  const vh = Math.max(480, viewportHeight || 844);
  const peek = Math.round(Math.min(Math.max(vh * 0.34, 248), 312));
  const expanded = Math.round(Math.min(vh * 0.84, Math.max(vh * 0.78, 520)));
  return { peek, expanded };
}

export function isSheetDetent(state: SheetState): state is SheetDetent {
  return state === "peek" || state === "expanded";
}

export function snapSheetDetent(
  height: number,
  velocity: number,
  detents: { peek: number; expanded: number },
  from: SheetDetent,
): SheetDetent {
  if (velocity > 0.55) return "peek";
  if (velocity < -0.55) return "expanded";
  const mid = (detents.peek + detents.expanded) / 2;
  if (height <= mid) return "peek";
  if (from === "peek" && height < detents.peek + 24) return "peek";
  return "expanded";
}

export function reduceSheet(machine: SheetMachine, event: SheetEvent): SheetMachine {
  switch (event.type) {
    case "REVEAL":
      return { state: event.preferPeek ? "peek" : "expanded", from: null, dragArmed: false };
    case "NEXT_ROUND":
      return { state: "hidden", from: null, dragArmed: false };
    case "TAP_PEEK":
      return { state: "peek", from: null, dragArmed: false };
    case "TAP_EXPAND":
      return { state: "expanded", from: null, dragArmed: false };
    case "TAP_HANDLE":
      if (machine.state === "peek") return { state: "expanded", from: null, dragArmed: false };
      if (machine.state === "expanded") return { state: "peek", from: null, dragArmed: false };
      return machine;
    case "POINTER_DOWN":
      if (!isSheetDetent(machine.state)) return machine;
      if (event.zone === "body") return machine;
      return { state: "dragging", from: machine.state, dragArmed: true };
    case "POINTER_MOVE":
      if (machine.state !== "dragging" || !machine.from) return machine;
      return machine;
    case "POINTER_UP": {
      if (machine.state !== "dragging" || !machine.from) return machine;
      if (Math.abs(event.height - event.detents[machine.from]) < 6 && Math.abs(event.velocity) < 0.15) {
        return { state: machine.from, from: null, dragArmed: false };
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
