import { describe, expect, it } from "vitest";
import { applyLintReplacement, lintLyrics } from "./antiGeneric";

const base = {
  vocabulary: ["parish", "fatality"],
  dialect: "general" as const,
  imagery: ["porch", "truck", "glass", "receipt"],
};

describe("lintLyrics", () => {
  it("flags a cliché pair and offers a replacement that is not the partner", () => {
    const lines = ["I chase the fire", "you are my desire"];
    const issue = lintLyrics({ ...base, lines }).find((item) => item.code === "cliche");
    expect(issue?.from).toBe("desire");
    expect(issue?.to).toBeTruthy();
    expect(issue?.to).not.toBe("desire");
    expect(issue?.to).not.toBe("fire");
    const next = applyLintReplacement(lines, issue!);
    expect(next[1]).toContain(issue?.to);
    expect(next[1]).not.toMatch(/\bdesire\b/);
    const again = lintLyrics({ ...base, lines: next });
    expect(again.some((item) => item.code === "cliche")).toBe(false);
  });

  it("flags night/light the same way", () => {
    const issue = lintLyrics({ ...base, lines: ["all night", "in the light"] }).find((item) => item.code === "cliche");
    expect(issue?.from).toBe("light");
    expect(issue?.to).toBeTruthy();
  });

  it("flags abstract filler and lets a concrete line pass", () => {
    const abstract = lintLyrics({ ...base, lines: ["the essence of my eternal soul"] });
    expect(abstract.some((item) => item.code === "abstract")).toBe(true);
    const concrete = lintLyrics({ ...base, lines: ["the truck bed still smells like cut grass"] });
    expect(concrete.some((item) => item.code === "abstract")).toBe(false);
  });

  it("requires one distinctive word in each 4-bar window", () => {
    const plain = lintLyrics({
      ...base,
      lines: ["i am in the", "and it was the", "to be on a", "of the and to"],
    });
    expect(plain.some((item) => item.code === "distinctive")).toBe(true);
    const marked = lintLyrics({
      ...base,
      lines: ["i am in the", "and it was the", "fatality on the step", "of the and to"],
    });
    expect(marked.some((item) => item.code === "distinctive")).toBe(false);
  });

  it("warns when none of the artist vocabulary appears", () => {
    const issues = lintLyrics({
      ...base,
      vocabulary: ["samson"],
      lines: ["glass on the porch", "truck by the store", "receipt in the dash", "boots on the step"],
    });
    expect(issues.some((item) => item.code === "vocabulary")).toBe(true);
  });

  it("stems plurals and flags new worn pairs on nearby end words", () => {
    const fires = lintLyrics({ ...base, lines: ["I count the fires", "and the desires"] }).find((item) => item.code === "cliche");
    expect(fires?.from).toBe("desires");
    const sky = lintLyrics({ ...base, lines: ["up in the sky", "living high"] }).find((item) => item.code === "cliche");
    expect(sky?.from).toBe("high");
    const distant = lintLyrics({
      ...base,
      lines: ["I chase the fire", "glass on the step", "truck by the store", "boots on the mat", "a clean room", "you are my desire"],
    });
    expect(distant.some((item) => item.code === "cliche")).toBe(false);
  });

  it("flags slogans, filler, identical runs, meta lines, soup, and the plus a bare modifier", () => {
    const issues = lintLyrics({
      ...base,
      lines: [
        "started from the bottom with the truck",
        "yeah yeah yeah on the porch",
        "the truck bed still smells like cut grass",
        "the faster",
      ],
    });
    expect(issues.some((item) => item.code === "slogan")).toBe(true);
    expect(issues.some((item) => item.message.toLowerCase().includes("filler"))).toBe(true);
    expect(issues.some((item) => item.code === "grammar")).toBe(true);
    const copies = lintLyrics({
      ...base,
      lines: ["glass on the porch", "glass on the porch", "glass on the porch", "glass on the porch"],
    });
    expect(copies.some((item) => item.code === "repeat")).toBe(true);
    const meta = lintLyrics({ ...base, lines: ["the bar pulls tight around the porch light"] });
    expect(meta.some((item) => item.code === "meta")).toBe(true);
    const soup = lintLyrics({ ...base, lines: ["receipt receipt receipt receipt"] });
    expect(soup.some((item) => item.code === "soup")).toBe(true);
  });

  it("counts a concrete noun as distinctive and hears dialect across the verse", () => {
    const concrete = lintLyrics({
      ...base,
      vocabulary: ["samson"],
      lines: ["the truck", "the bed", "the grass", "the porch"],
    });
    expect(concrete.some((item) => item.code === "distinctive")).toBe(false);
    const split = lintLyrics({
      ...base,
      dialect: "general",
      lines: ["hella bright on the step", "porch light in the parish"],
      refs: [
        { sectionId: "verse-1", lineId: "a", role: "verse" },
        { sectionId: "verse-1", lineId: "b", role: "verse" },
      ],
    });
    expect(split.some((item) => item.code === "dialect")).toBe(true);
    const separate = lintLyrics({
      ...base,
      dialect: "general",
      lines: ["hella bright on the step", "porch light in the parish"],
      refs: [
        { sectionId: "verse-1", lineId: "a", role: "verse" },
        { sectionId: "verse-2", lineId: "b", role: "verse" },
      ],
    });
    expect(separate.some((item) => item.code === "dialect")).toBe(false);
  });

  it("flags dialect mixing and allows a matching regional marker", () => {
    const mixed = lintLyrics({
      ...base,
      dialect: "gulf",
      lines: ["hella bright by the parish"],
    });
    expect(mixed.some((item) => item.code === "dialect")).toBe(true);
    const local = lintLyrics({
      ...base,
      dialect: "gulf",
      lines: ["porch light on the parish"],
    });
    expect(local.some((item) => item.code === "dialect")).toBe(false);
    const generalMix = lintLyrics({
      ...base,
      dialect: "general",
      lines: ["hella bright by the parish"],
    });
    expect(generalMix.some((item) => item.code === "dialect")).toBe(true);
  });
});
