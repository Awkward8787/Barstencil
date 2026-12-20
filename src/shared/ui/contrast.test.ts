import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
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

  it("keeps control borders at 3:1 and sung booth lines readable on black", () => {
    for (const name of ["dark", "light"] as const) {
      const theme = themes[name];
      expect(contrastRatio(theme.line, theme.bg0)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(theme.line, theme.bg1)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(theme.line, theme.bg2)).toBeGreaterThanOrEqual(3);
    }
    expect(contrastRatio("#8a8a8a", "#000000")).toBeGreaterThanOrEqual(3);
    const css = readFileSync(new URL("../../renderer/styles.css", import.meta.url), "utf8");
    expect(css).toContain("#8a8a8a");
    expect(css).toMatch(/\.rail button \{ width: auto; flex: 0 0 auto; white-space: nowrap; min-height: 44px; \}/);
  });
});
