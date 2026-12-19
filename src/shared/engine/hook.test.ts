import { describe, expect, it } from "vitest";
import { analyzeHook } from "./hook";

describe("analyzeHook", () => {
  it("scores a short repeated hook as simple, direct, and dual-delivery", () => {
    const hook = analyzeHook([
      { text: "don't call when you're lonely", flow: "melodic" },
      { text: "read the text, then leave it", flow: "staccato" },
      { text: "don't call when you're lonely", flow: "melodic" },
      { text: "porch light, locked phone", flow: "triplet" },
      { text: "don't call when you're lonely", flow: "melodic" },
    ]);
    expect(hook.centralPhraseCount).toBe(1);
    expect(hook.centralPhraseCount).toBeLessThanOrEqual(2);
    expect(hook.repetitionCount).toBe(3);
    expect(hook.centralPhrases[0]).toMatch(/don't call when you're lonely/);
    expect(hook.melodicSimplicity).toBeGreaterThanOrEqual(70);
    expect(hook.emotionalDirectness).toBeGreaterThanOrEqual(60);
    expect(hook.dualDelivery).toBe(true);
    expect(hook.notes.join(" ")).toMatch(/repeat/i);
  });

  it("scores dense one-off lines as less singable and not dual-delivery", () => {
    const dense = analyzeHook([
      { text: "parliamentary calibration of the ventilator", flow: "triplet" },
      { text: "jurisdictional apparatus under fluorescent tubing", flow: "triplet" },
      { text: "idiosyncratic calibration of municipal ledgers", flow: "triplet" },
    ]);
    expect(dense.melodicSimplicity).toBeLessThan(45);
    expect(dense.dualDelivery).toBe(false);
    expect(dense.repetitionCount).toBe(1);
  });

  it("locks a bar that matches the flow grid more tightly than a crowded bar", () => {
    const locked = analyzeHook([{ text: "glass brick porch dust", flow: "staccato" }]);
    const crowded = analyzeHook([
      { text: "glass brick porch dust and a long extra syllable pile", flow: "staccato" },
    ]);
    expect(locked.rhythmicLock).toBeGreaterThanOrEqual(90);
    expect(locked.rhythmicLock).toBeGreaterThan(crowded.rhythmicLock);
  });
});
