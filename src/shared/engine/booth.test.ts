import { describe, expect, it } from "vitest";
import { barDurationMs, beatDurationMs, initialBooth, jumpToSection, nudgeBpm, stepBeat, tripletSlots, type BoothPosition } from "./booth";

const verse = { bars: 16, flowAt: (bar: number) => (bar === 5 ? "melodic" : "triplet") as "melodic" | "triplet" };
const hook = { bars: 8, flowAt: () => "melodic" as const };

describe("booth timing", () => {
  it("locks the beat and the bar to the BPM", () => {
    expect(beatDurationMs(120)).toBe(500);
    expect(barDurationMs(120)).toBe(2000);
    expect(beatDurationMs(140)).toBeCloseTo(60000 / 140, 5);
  });

  it("counts in four beats before bar 1, then advances a bar every four beats", () => {
    let position = initialBooth();
    expect(position.phase).toBe("count-in");
    expect(position.countInBeat).toBe(1);
    position = stepBeat(position, [verse], false);
    position = stepBeat(position, [verse], false);
    position = stepBeat(position, [verse], false);
    expect(position.countInBeat).toBe(4);
    position = stepBeat(position, [verse], false);
    expect(position).toMatchObject({ phase: "bar", sectionIndex: 0, bar: 1, beat: 1 });
    position = stepBeat(position, [verse], false);
    position = stepBeat(position, [verse], false);
    position = stepBeat(position, [verse], false);
    expect(position.beat).toBe(4);
    position = stepBeat(position, [verse], false);
    expect(position).toMatchObject({ bar: 2, beat: 1 });
  });

  it("loops the current section or walks into the next one", () => {
    let looped: BoothPosition = { phase: "bar", countInBeat: 0, sectionIndex: 0, bar: 2, beat: 4 };
    looped = stepBeat(looped, [{ bars: 2, flowAt: () => "triplet" }], true);
    expect(looped).toMatchObject({ sectionIndex: 0, bar: 1, beat: 1, phase: "bar" });

    let moving: BoothPosition = { phase: "bar", countInBeat: 0, sectionIndex: 0, bar: 16, beat: 4 };
    moving = stepBeat(moving, [verse, hook], false);
    expect(moving).toMatchObject({ sectionIndex: 1, bar: 1, beat: 1 });
  });

  it("nudges BPM inside the playable range and marks triplet slots", () => {
    expect(nudgeBpm(120, 5)).toBe(125);
    expect(nudgeBpm(120, -5)).toBe(115);
    expect(nudgeBpm(60, -5)).toBe(60);
    expect(nudgeBpm(198, 5)).toBe(200);
    expect(tripletSlots("triplet")).toBe(3);
    expect(tripletSlots("staccato")).toBe(1);
    expect(jumpToSection(2).sectionIndex).toBe(2);
    expect(jumpToSection(2).phase).toBe("count-in");
  });
});
