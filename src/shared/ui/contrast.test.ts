import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { schemeColors, themes } from "./tokens";

describe("studio contrast", () => {
  it("matches the known black and white ratio", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 0);
  });

  it("keeps text, muted type, and button labels at AA in both themes", () => {
    for (const name of ["dark", "light"] as const) {
      const theme = themes[name];
      expect(contrastRatio(theme.ink, theme.bg0)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.muted, theme.bg0)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.muted, theme.bg1)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.ink, theme.bg2)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.accentInk, theme.accent)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.dangerInk, theme.danger)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.okInk, theme.ok)).toBeGreaterThanOrEqual(4.5);
    }
    for (const chip of Object.values(schemeColors)) {
      expect(contrastRatio(chip.ink, chip.bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
