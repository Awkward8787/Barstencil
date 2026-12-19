import { describe, expect, it } from "vitest";
import { importCatalog } from "./catalog";

describe("importCatalog", () => {
  it("measures rhyme density, cadence, and vocabulary from pasted lines", () => {
    const rhymed = importCatalog("parish lights on the garden\nharden up when the garden\nhella traffic on the bridge");
    const plain = importCatalog("the cat sat down\nblue wires crossed\nopen a window");
    expect(rhymed.lineCount).toBe(3);
    expect(rhymed.rhymeDensity).toBeGreaterThan(plain.rhymeDensity);
    expect(rhymed.cadence.perLine).toHaveLength(3);
    expect(rhymed.cadence.mean).toBeGreaterThan(0);
    expect(rhymed.vocabularyMarkers.join(" ")).not.toMatch(/\b(the|on|and)\b/);
    expect(rhymed.dialectHits.gulf).toContain("parish");
    expect(rhymed.dialectHits.bay).toContain("hella");
    expect(plain.rhymeDensity).toBe(0);
  });
});
