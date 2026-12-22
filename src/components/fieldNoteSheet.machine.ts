export type SheetState = "hidden" | "expanded" | "peek" | "dragging" | "settling";

export type SheetEvent =
  | { type: "REVEAL"; preferPeek: boolean }
  | { type: "NEXT_ROUND" }
  | { type: "POINTER_DOWN"; zone: "handle" | "peek" | "body"; scrollTop: number }
  | { type: "POINTER_MOVE"; dy: number; dx: number; scrollTop: number }
  | { type: "POINTER_UP"; dy: number; velocity: number }
  | { type: "POINTER_CANCEL" }
  | { type: "TAP_PEEK" }
  | { type: "TAP_EXPAND" }
  | { type: "TAP_HANDLE" };

export type SheetMachine = {
  state: SheetState;
  from: "expanded" | "peek" | null;
  dragArmed: boolean;
};

export const INITIAL_SHEET: SheetMachine = { state: "hidden", from: null, dragArmed: false };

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
      if (machine.state !== "expanded" && machine.state !== "peek") return machine;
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
        if (event.dy <= 0) return { state: machine.from, from: null, dragArmed: false };
        return { ...machine, dragArmed: true };
      }
      return machine;
    case "POINTER_UP": {
      if (machine.state !== "dragging" || !machine.from) return machine;
      if (Math.abs(event.dy) < 6) {
        return {
          state: machine.from === "peek" ? "expanded" : machine.from,
          from: null,
          dragArmed: false,
        };
      }
      if (machine.from === "expanded") {
        const toPeek = (event.dy > 60 || event.velocity > 0.5) && event.velocity > -0.3;
        return { state: toPeek ? "peek" : "expanded", from: null, dragArmed: false };
      }
      const toExpanded = (event.dy < -60 || event.velocity < -0.5) && event.velocity < 0.3;
      return { state: toExpanded ? "expanded" : "peek", from: null, dragArmed: false };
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
