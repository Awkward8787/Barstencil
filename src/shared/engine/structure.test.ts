import { describe, expect, it } from "vitest";
import { editSectionBars, getStructure, listStructures } from "./structure";

describe("structure templates", () => {
  it("ships the four required song maps", () => {
    const hard = getStructure("hard-trap");
    expect(hard.sections.map((section) => section.role)).toEqual([
      "intro",
      "hook",
      "verse",
      "hook",
      "verse",
      "hook",
    ]);
    expect(hard.sections.find((section) => section.id === "verse-1")).toMatchObject({
      bars: 8,
      minBars: 8,
      maxBars: 12,
    });

    const melodic = getStructure("melodic-trap");
    expect(melodic.sections.map((section) => section.role)).toEqual([
      "hook",
      "verse",
      "pre-hook",
      "hook",
      "verse",
      "hook",
      "outro",
    ]);
    expect(melodic.sections.find((section) => section.id === "verse-1")?.bars).toBe(12);
    expect(melodic.sections.find((section) => section.id === "verse-1")?.maxBars).toBe(16);

    const trapsoul = getStructure("trapsoul");
    expect(trapsoul.sections.map((section) => section.role)).toEqual([
      "verse",
      "chorus",
      "verse",
      "chorus",
      "bridge",
      "chorus",
      "outro",
    ]);
    expect(trapsoul.sections.find((section) => section.id === "bridge")).toMatchObject({
      bars: 4,
      minBars: 4,
      maxBars: 4,
    });

    const story = getStructure("story-rap");
    expect(story.sections.map((section) => section.role)).toEqual([
      "intro",
      "verse",
      "hook",
      "verse",
      "hook",
      "outro",
    ]);
    expect(story.sections.find((section) => section.id === "verse-1")?.bars).toBe(16);
    expect(listStructures().map((structure) => structure.id)).toEqual([
      "hard-trap",
      "melodic-trap",
      "trapsoul",
      "story-rap",
    ]);
  });

  it("clamps an edited bar count to the section range", () => {
    const template = getStructure("hard-trap");
    const raised = editSectionBars(template, "verse-1", 12);
    expect(raised).not.toBe(template);
    expect(raised.sections.find((section) => section.id === "verse-1")?.bars).toBe(12);
    expect(editSectionBars(template, "verse-1", 40).sections.find((section) => section.id === "verse-1")?.bars).toBe(12);
    expect(editSectionBars(template, "verse-1", 2).sections.find((section) => section.id === "verse-1")?.bars).toBe(8);
    expect(template.sections.find((section) => section.id === "verse-1")?.bars).toBe(8);
  });
});
