import { describe, expect, it } from "vitest";
import {
  eightOhEightSteps,
  hatSteps,
  keyRootMidi,
  parseChord,
  scheduleTimes,
  stepDurationSeconds,
} from "./production";

describe("production pocket", () => {
  it("parses triads, minor 7 flat 5, dominant 7, and augmented chords", () => {
    const c = parseChord("C");
    expect(c.frequencies[0]).toBeCloseTo(261.63, 1);
    expect(c.frequencies[1]).toBeCloseTo(329.63, 1);
    expect(c.frequencies[2]).toBeCloseTo(392.0, 1);
    expect(parseChord("Dm7b5").midi).toHaveLength(4);
    const g7 = parseChord("G7");
    expect(g7.midi[3]! - g7.midi[0]!).toBe(10);
    const aug = parseChord("Faug");
    expect(aug.midi[2]! - aug.midi[0]!).toBe(8);
  });

  it("schedules more hat events for rolling grids than sparse grids", () => {
    expect(hatSteps("rolling").length).toBeGreaterThan(hatSteps("sparse").length);
    expect(hatSteps("triplet")).toHaveLength(12);
    const rolling = scheduleTimes(120, 1, "rolling", 0);
    const sparse = scheduleTimes(120, 1, "sparse", 0);
    expect(rolling.length).toBeGreaterThan(sparse.length);
    expect(stepDurationSeconds(120, "sparse")).toBeCloseTo(0.125, 5);
  });

  it("places 808s on the backbeat grid and maps keys to bass midi", () => {
    expect(eightOhEightSteps("backbeat")).toEqual(expect.arrayContaining([0, 8]));
    expect(keyRootMidi("C minor")).toBe(36);
    expect(keyRootMidi("F# minor")).toBe(42);
  });
});
