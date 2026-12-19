import { describe, expect, it } from "vitest";
import { buildFlowGrid } from "./flow";

describe("buildFlowGrid", () => {
  it("builds a triplet grid with three onsets on every beat", () => {
    const grid = buildFlowGrid({ bars: 2, pattern: "triplet", switchEvery: 8, adlibs: ["yeah"] });
    expect(grid.slotsPerBeat).toBe(3);
    const beat = grid.cells.filter((cell) => cell.bar === 1 && cell.beat === 1);
    expect(beat).toHaveLength(3);
    expect(beat.every((cell) => cell.kind === "onset")).toBe(true);
  });

  it("keeps staccato hits on the beat and rests inside it", () => {
    const grid = buildFlowGrid({ bars: 1, pattern: "staccato", switchEvery: 8, adlibs: ["huh"] });
    const beat = grid.cells.filter((cell) => cell.beat === 2);
    expect(beat[0]?.kind).toBe("onset");
    expect(beat.slice(1).every((cell) => cell.kind === "rest")).toBe(true);
  });

  it("ties the back half of each melodic beat", () => {
    const grid = buildFlowGrid({ bars: 1, pattern: "melodic", switchEvery: 8, adlibs: [] });
    expect(grid.slotsPerBeat).toBe(2);
    expect(grid.cells.filter((cell) => cell.kind === "tie")).toHaveLength(4);
    expect(grid.adlibs[0]).toEqual({ bar: 1, beat: 4, text: "" });
  });

  it("marks flow switches every 4 bars and rotates the beat-4 ad-lib lane", () => {
    const grid = buildFlowGrid({
      bars: 16,
      pattern: "triplet",
      switchEvery: 4,
      adlibs: ["yeah", "ayy"],
    });
    expect(grid.switches).toEqual([5, 9, 13]);
    expect(grid.adlibs).toHaveLength(16);
    expect(grid.adlibs[0]).toEqual({ bar: 1, beat: 4, text: "yeah" });
    expect(grid.adlibs[1]?.text).toBe("ayy");
    expect(grid.adlibs.every((pocket) => pocket.beat === 4)).toBe(true);
  });
});
