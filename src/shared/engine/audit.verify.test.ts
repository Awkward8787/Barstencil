import { describe, expect, it } from "vitest";
import { listArtists } from "./artists";
import { commitSong, composeSong } from "./compose";
import { findMosaicRhymes, findInternalRhymes, runsRespectBounds, endSchemeRunLengths } from "./rhyme";
import { frameBank } from "./scaffold";
import { listThemes } from "./themes";
import { lexiconWords } from "./lexicon";
import { findRhymes } from "./phonetics";

const now = "2026-01-01T00:00:00.000Z";

describe("audit verification", () => {
  it("keeps a real offline lexicon and shows eight rhyme-desk hits", () => {
    const words = lexiconWords();
    expect(words.length).toBeGreaterThanOrEqual(3000);
    expect(words.length).toBeLessThanOrEqual(5000);
    const hits = findRhymes("store", words, { lazy: false, minSyllables: 1, maxSyllables: 3, limit: 8 });
    expect(hits).toHaveLength(8);
  });

  it("gives every artist at least twelve verse frames", () => {
    for (const artist of listArtists()) {
      const frames = frameBank(artist.id, "verse");
      expect(new Set(frames.map((frame) => frame.text)).size).toBeGreaterThanOrEqual(12);
    }
  });

  it("writes distinct lines across artists, themes, and titles without the-plus-adjective ends", () => {
    const themes = listThemes().map((theme) => theme.id);
    const badEnd = /\bthe\s+(faster|harder|harden|slower|bigger|greater)\b/i;
    for (const artist of listArtists()) {
      for (const themeId of themes.slice(0, 2)) {
        const first = composeSong({ title: `${artist.name} blue`, artistId: artist.id, themeId, now });
        const second = composeSong({ title: `${artist.name} gold`, artistId: artist.id, themeId, now });
        const verses = first.sections.filter((section) => section.role === "verse");
        const verseText = verses.map((section) => section.lines.map((line) => line.text).join("\n"));
        expect(new Set(verseText).size).toBe(verseText.length);
        if (verses.length >= 2) {
          const left = new Set(verses[0]?.lines.map((line) => line.text));
          const shared = verses[1]?.lines.filter((line) => left.has(line.text)).length ?? 0;
          expect(shared / Math.max(1, verses[0]?.lines.length ?? 1)).toBeLessThan(0.5);
        }
        const blob = first.sections.flatMap((section) => section.lines.map((line) => line.text)).join("\n");
        const other = second.sections.flatMap((section) => section.lines.map((line) => line.text)).join("\n");
        expect(blob).not.toBe(other);
        expect(blob).not.toMatch(badEnd);
        expect(first.validation.passed).toBe(6);
        for (const verse of verses) {
          expect(runsRespectBounds(endSchemeRunLengths(first.rhymeDiagram.cells, verse.id))).toBe(true);
        }
      }
    }
  });

  it("fails the gate on a bad line and hears mosaic plus internal rhyme", () => {
    const song = composeSong({ title: "Gate", artistId: "larry-june", seed: 4, now });
    const section = song.sections.find((item) => item.role === "verse")!;
    const broken = {
      ...song,
      sections: song.sections.map((item) =>
        item.id === section.id
          ? {
              ...item,
              lines: item.lines.map((line, index) =>
                index === 0 ? { ...line, text: "yeah yeah yeah the faster" } : line,
              ),
            }
          : item,
      ),
    };
    const checked = composeSong({ title: song.title, artistId: song.artistId, themeId: song.themeId, seed: 4, now });
    expect(checked.validation.passed).toBe(6);
    const failed = commitSong(broken);
    expect(failed.validation.checks.find((check) => check.id === "cliches")?.pass).toBe(false);
    expect(findMosaicRhymes("the invitation at the station").length).toBeGreaterThan(0);
    expect(findInternalRhymes("the garden meets the harden").some((hit) => hit.left === "garden" && hit.right === "harden")).toBe(true);
  });
});
