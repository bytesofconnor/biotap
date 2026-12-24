import { describe, expect, it } from "vitest";
import {
  INITIAL_SHEET,
  reduceSheet,
  sheetDetentHeights,
  snapSheetDetent,
} from "./fieldNoteSheet.machine";

const DETENTS = sheetDetentHeights(844);

describe("field note peek machine", () => {
  it("T19-1 expanded drag down past mid snaps to peek; short stay near expanded stays expanded", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: false });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "handle", scrollTop: 0 });
    machine = reduceSheet(machine, {
      type: "POINTER_UP",
      height: DETENTS.peek + 10,
      velocity: 0.1,
      detents: DETENTS,
    });
    expect(machine.state).toBe("peek");

    machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: false });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "handle", scrollTop: 0 });
    machine = reduceSheet(machine, {
      type: "POINTER_UP",
      height: DETENTS.expanded - 20,
      velocity: 0.1,
      detents: DETENTS,
    });
    expect(machine.state).toBe("expanded");
  });

  it("T19-2 a downward flick from expanded peeks", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: false });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "handle", scrollTop: 0 });
    machine = reduceSheet(machine, {
      type: "POINTER_UP",
      height: DETENTS.expanded - 20,
      velocity: 0.6,
      detents: DETENTS,
    });
    expect(machine.state).toBe("peek");
  });

  it("T19-3 peek drag up or tap expands", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "peek", scrollTop: 0 });
    machine = reduceSheet(machine, {
      type: "POINTER_UP",
      height: DETENTS.expanded - 40,
      velocity: -0.1,
      detents: DETENTS,
    });
    expect(machine.state).toBe("expanded");

    machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true });
    machine = reduceSheet(machine, { type: "TAP_EXPAND" });
    expect(machine.state).toBe("expanded");
  });

  it("T19-4 body drag only starts when scrolled to the top", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: false });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "body", scrollTop: 12 });
    expect(machine.state).toBe("expanded");

    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "body", scrollTop: 0 });
    expect(machine.state).toBe("dragging");
    machine = reduceSheet(machine, { type: "POINTER_MOVE", dy: 12, dx: 1, scrollTop: 0 });
    expect(machine.state).toBe("dragging");
  });

  it("T19-5 cancel restores the start state and next round hides the sheet", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: false });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "handle", scrollTop: 0 });
    machine = reduceSheet(machine, { type: "POINTER_CANCEL" });
    expect(machine.state).toBe("expanded");
    machine = reduceSheet(machine, { type: "NEXT_ROUND" });
    expect(machine.state).toBe("hidden");
  });

  it("supports mini detent via flick and snap", () => {
    let machine = reduceSheet(INITIAL_SHEET, { type: "REVEAL", preferPeek: true });
    machine = reduceSheet(machine, { type: "POINTER_DOWN", zone: "handle", scrollTop: 0 });
    machine = reduceSheet(machine, {
      type: "POINTER_UP",
      height: DETENTS.mini + 8,
      velocity: 0.7,
      detents: DETENTS,
    });
    expect(machine.state).toBe("mini");

    machine = reduceSheet(machine, { type: "TAP_HANDLE" });
    expect(machine.state).toBe("peek");
    machine = reduceSheet(machine, { type: "TAP_HANDLE" });
    expect(machine.state).toBe("expanded");
    machine = reduceSheet(machine, { type: "TAP_HANDLE" });
    expect(machine.state).toBe("peek");
  });

  it("snapSheetDetent prefers nearest detent when velocity is low", () => {
    expect(snapSheetDetent(70, 0, DETENTS, "peek")).toBe("mini");
    expect(snapSheetDetent(160, 0, DETENTS, "mini")).toBe("peek");
    expect(snapSheetDetent(400, 0, DETENTS, "peek")).toBe("expanded");
  });
});
