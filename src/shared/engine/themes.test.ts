import { describe, expect, it } from "vitest";
import { countPhraseSyllables } from "./phonetics";
import { bestTheme, getTheme, imageChunks, listThemes, themeAffinity } from "./themes";

describe("theme database", () => {
  it("covers the seven lyrical territories with concrete banks", () => {
    expect(listThemes().map((theme) => theme.id)).toEqual([
      "street-economy",
      "romantic-vulnerability",
      "ambition-luxury",
      "heartbreak-trust",
      "cultural-commentary",
      "fashion-braggadocio",
      "regional-authenticity",
    ]);
    for (const theme of listThemes()) {
      expect(theme.summary.length).toBeGreaterThan(40);
      expect(theme.imagery.length).toBeGreaterThanOrEqual(6);
      expect(theme.hooks.length).toBeGreaterThanOrEqual(1);
      expect(theme.imagery.every((line) => line.split(" ").length <= 4)).toBe(true);
    }
  });

  it("scores concrete theme language above abstract filler", () => {
    const theme = getTheme("regional-authenticity");
    const image = theme.imagery[0];
    expect(image).toBeTruthy();
    const hit = themeAffinity(`left the ${image} on the step`, theme);
    const miss = themeAffinity("the essence of my eternal soul", theme);
    expect(hit).toBeGreaterThan(miss);
    expect(hit).toBeGreaterThan(0);
    expect(miss).toBe(0);
  });

  it("picks the theme whose imagery is actually in the line", () => {
    const fashion = getTheme("fashion-braggadocio");
    const phrase = fashion.imagery[0] ?? "";
    const winner = bestTheme(`fresh ${phrase} on the rail`);
    expect(winner.theme.id).toBe("fashion-braggadocio");
  });

  it("declares chunk syllable counts that match the counter", () => {
    expect(imageChunks().length).toBeGreaterThanOrEqual(21);
    for (const chunk of imageChunks()) {
      expect(countPhraseSyllables(chunk.text)).toBe(chunk.syllables);
    }
  });
});
