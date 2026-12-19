import { describe, expect, it } from "vitest";
import { listArtists } from "./artists";
import { applySongReplacement, composeSong, confidenceScore, resizeSection, updateLineText } from "./compose";
import { countSyllables } from "./phonetics";

const now = "2026-01-01T00:00:00.000Z";

function endSchemes(song: ReturnType<typeof composeSong>, sectionId: string) {
  return song.rhymeDiagram.cells
    .filter((cell) => cell.sectionId === sectionId && cell.position === "end")
    .sort((left, right) => left.bar - right.bar);
}

function runLengths(schemes: string[]): number[] {
  const lengths: number[] = [];
  let current = "";
  let count = 0;
  for (const scheme of schemes) {
    if (scheme === "·") continue;
    if (scheme === current) count += 1;
    else {
      if (count) lengths.push(count);
      current = scheme;
      count = 1;
    }
  }
  if (count) lengths.push(count);
  return lengths;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

describe("confidenceScore", () => {
  const allOn = {
    bpmInRange: true,
    keyMatch: true,
    themeMatch: true,
    flowMatch: true,
    tensionMatch: true,
    hookFit: true,
    vocabularyFit: true,
    structureMatch: true,
    gateRatio: 1,
    concrete: true,
  };

  it("sums weighted matches to a real percentage", () => {
    expect(confidenceScore(allOn)).toBe(100);
    expect(confidenceScore({ ...allOn, bpmInRange: false, keyMatch: false, themeMatch: false, flowMatch: false, tensionMatch: false, hookFit: false, vocabularyFit: false, structureMatch: false, gateRatio: 0, concrete: false })).toBe(0);
    expect(confidenceScore({ ...allOn, bpmInRange: true, keyMatch: false, themeMatch: false, flowMatch: false, tensionMatch: false, hookFit: false, vocabularyFit: false, structureMatch: false, gateRatio: 0, concrete: false })).toBe(10);
  });
});

describe("composeSong", () => {
  it("is deterministic for the same seed", () => {
    const input = { title: "Ledger", artistId: "future", seed: 19, now };
    expect(composeSong(input)).toEqual(composeSong(input));
  });

  it("composes every built-in profile inside its pocket and through the six-point gate", () => {
    for (const artist of listArtists()) {
      const song = composeSong({ title: artist.name, artistId: artist.id, seed: 7, now });
      expect(song.artistName).toBe(artist.name);
      expect(song.confidence).toBeGreaterThanOrEqual(0);
      expect(song.confidence).toBeLessThanOrEqual(100);
      expect(song.bpm).toBeGreaterThanOrEqual(artist.bpmMin);
      expect(song.bpm).toBeLessThanOrEqual(artist.bpmMax);
      expect(artist.keys).toContain(song.key);
      expect(song.validation.checks.map((check) => check.id)).toEqual([
        "rhyme-switches",
        "hummable-hook",
        "adlib-space",
        "flow-switch",
        "theme-alignment",
        "cliches",
      ]);
      expect(song.validation.passed).toBe(6);
      expect(song.sections.every((section) => section.lines.length === section.bars)).toBe(true);
      expect(song.whyThisWorks.length).toBeGreaterThanOrEqual(3);
      expect(song.hook.centralPhraseCount).toBeLessThanOrEqual(2);
      expect(song.lint.filter((issue) => issue.severity === "error")).toEqual([]);
    }
  });

  it("builds Kendrick's arc, three schemes, monologue, and contradiction", () => {
    const song = composeSong({ title: "Witness", artistId: "kendrick-lamar", seed: 3, now });
    const verse = song.sections.find((section) => section.id === "verse-1");
    expect(verse).toBeTruthy();
    expect(verse!.lines.filter((line) => line.switchBefore).length).toBeGreaterThanOrEqual(3);
    expect(verse!.lines[4]?.flow).not.toBe(verse!.lines[3]?.flow);
    const ends = endSchemes(song, "verse-1");
    for (const bar of [3, 7, 11, 15]) expect(ends.find((cell) => cell.bar === bar)?.scheme).toBe("·");
    const early = song.rhymeDiagram.cells.filter(
      (cell) => cell.sectionId === "verse-1" && (cell.bar === 1 || cell.bar === 2) && cell.scheme !== "·",
    );
    expect(new Set(early.map((cell) => cell.scheme)).size).toBeGreaterThanOrEqual(3);
    expect(early.some((cell) => cell.bar === 1 && cell.beat === 4 && cell.position === "end")).toBe(true);
    expect(early.some((cell) => cell.bar === 1 && cell.beat === 2 && cell.position === "internal")).toBe(true);
    const first = average(runLengths(ends.filter((cell) => cell.bar <= 5).map((cell) => cell.scheme)));
    const middle = average(runLengths(ends.filter((cell) => cell.bar >= 6 && cell.bar <= 10).map((cell) => cell.scheme)));
    expect(first).toBeGreaterThan(middle);
    const text = verse!.lines.map((line) => line.text.toLowerCase());
    expect(verse!.lines.some((line) => line.monologue)).toBe(true);
    expect(text.join(" ")).toMatch(/prodigal|psalm|samson/);
    const contradiction = text.findIndex((line) => line.includes("never") && line.includes("porch"));
    expect(contradiction).toBeGreaterThan(0);
    expect(text.slice(0, contradiction).some((line) => line.includes("porch"))).toBe(true);
    expect(song.sections.find((section) => section.role === "outro")!.lines.some((line) => line.text.includes("porch"))).toBe(true);
  });

  it("follows Future, Migos, Bryson, Ne-Yo, and Usher signatures", () => {
    const future = composeSong({ title: "Lock", artistId: "future", seed: 2, now });
    expect(future.sections.some((section) => section.role === "pre-hook")).toBe(true);
    expect(future.hook.dualDelivery).toBe(true);
    expect(future.production.vocal.leadVsAdlib).toMatch(/wider/i);
    expect(future.sections.flatMap((section) => section.lines).some((line) => line.voice === "stack")).toBe(true);

    const migos = composeSong({ title: "Threes", artistId: "migos", seed: 2, now });
    const migosVerse = migos.sections.find((section) => section.role === "verse")!;
    expect(new Set(migosVerse.lines.map((line) => line.voice))).toEqual(new Set(["lead", "answer", "stack"]));
    expect(migos.sections.filter((section) => section.role === "hook").every((section) => section.lines.every((line) => line.flow === "triplet"))).toBe(true);

    const bryson = composeSong({ title: "Boundary", artistId: "bryson-tiller", seed: 2, now });
    expect(bryson.sections.find((section) => section.id === "bridge")?.bars).toBe(4);
    expect(bryson.hook.centralPhrases.join(" ")).toMatch(/don't/i);
    expect(bryson.production.chords.some((chord) => /m7b5|aug|7/.test(chord))).toBe(true);

    const neyo = composeSong({ title: "Plain", artistId: "ne-yo", seed: 2, now });
    expect(neyo.sections[0]?.role).toBe("hook");
    const hookWord = "plain";
    expect(neyo.sections.filter((section) => section.role === "verse").some((section) => section.lines.some((line) => line.text.toLowerCase().includes(hookWord)))).toBe(true);

    const usher = composeSong({ title: "Room", artistId: "usher", seed: 2, now });
    expect(usher.intent.length).toBeGreaterThan(20);
    const motif = usher.continuityMotif;
    expect(motif.length).toBeGreaterThan(3);
    expect(usher.sections.filter((section) => section.role === "chorus").some((section) => section.lines.some((line) => line.text.includes(motif)))).toBe(true);
    expect(usher.sections.find((section) => section.role === "outro")!.lines.some((line) => line.text.includes(motif))).toBe(true);
  });

  it("keeps regional markers inside the chosen dialect", () => {
    const gulf = composeSong({ title: "Parish", artistId: "hurricane-wisdom-currensy", seed: 5, now });
    expect(gulf.sections.flatMap((section) => section.lines).some((line) => /\bparish\b/i.test(line.text))).toBe(true);
    const larry = composeSong({ title: "Slow", artistId: "larry-june", seed: 5, now });
    expect(larry.sections.flatMap((section) => section.lines).some((line) => /\b(truck|whiskey|boots)\b/i.test(line.text))).toBe(true);
    const huncho = composeSong({ title: "Hem", artistId: "huncho", seed: 5, now });
    expect(huncho.sections.flatMap((section) => section.lines).some((line) => /\b(leather|silhouette|pendant)\b/i.test(line.text))).toBe(true);
    const primo = composeSong({ title: "Cipher", artistId: "primo-rice", seed: 5, now });
    const endings = primo.sections
      .filter((section) => section.role === "verse")
      .flatMap((section) => section.lines)
      .map((line) => line.text.trim().split(/\s+/).at(-1) ?? "")
      .map((word) => word.replace(/[^a-z]/gi, ""));
    expect(endings.every((word) => countSyllables(word) >= 3)).toBe(true);
  });

  it("recalculates the gate when a line turns generic, then applies the replacement", () => {
    const song = composeSong({ title: "Edit", artistId: "larry-june", seed: 8, now });
    const section = song.sections[0]!;
    const line = section.lines[0]!;
    const wrecked = updateLineText(song, section.id, line.id, "fire and desire in the club tonight");
    expect(wrecked.validation.checks.find((check) => check.id === "cliches")?.pass).toBe(false);
    const issue = wrecked.lint.find((item) => item.code === "cliche" && item.to);
    expect(issue).toBeTruthy();
    const fixed = applySongReplacement(wrecked, issue!);
    expect(fixed.sections[0]?.lines[0]?.text).toContain(issue!.to);
    expect(fixed.lint.some((item) => item.code === "cliche" && item.from === "desire")).toBe(false);
  });

  it("drops confidence when every line becomes abstract filler", () => {
    const song = composeSong({ title: "Score", artistId: "ne-yo", seed: 6, now });
    let wrecked = song;
    for (const section of song.sections) {
      for (const line of section.lines) {
        wrecked = updateLineText(wrecked, section.id, line.id, "the essence of my eternal soul");
      }
    }
    expect(wrecked.confidence).toBeLessThan(song.confidence);
  });

  it("resizes a verse inside its bar range", () => {
    const song = composeSong({ title: "Bars", artistId: "migos", seed: 1, now });
    const resized = resizeSection(song, "verse-1", 12);
    expect(resized.sections.find((section) => section.id === "verse-1")?.lines).toHaveLength(12);
    const clamped = resizeSection(song, "verse-1", 2);
    expect(clamped.sections.find((section) => section.id === "verse-1")?.bars).toBe(8);
  });

  it("composes from a custom artist profile", () => {
    const custom = { ...listArtists().find((artist) => artist.id === "huncho")!, id: "custom-1", name: "Local Writer", custom: true };
    const song = composeSong({ title: "Local", artistId: "custom-1", customArtists: [custom], seed: 1, now });
    expect(song.artistName).toBe("Local Writer");
    expect(song.confidence).toBeGreaterThanOrEqual(0);
  });
});
