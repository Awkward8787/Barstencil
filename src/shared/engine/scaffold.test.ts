import { describe, expect, it } from "vitest";
import { listArtists } from "./artists";
import { composeSong } from "./compose";
import { countSyllables } from "./phonetics";
import { buildScaffold, isTokenSoup } from "./scaffold";

const now = "2026-01-01T00:00:00.000Z";

describe("buildScaffold", () => {
  it("ends on the rhyme word inside a grammatical bar", () => {
    const line = buildScaffold({ artistId: "future", role: "verse", bar: 1, endWord: "garden" });
    expect(line.endsWith("garden")).toBe(true);
    expect(isTokenSoup(line)).toBe(false);
    expect(line).not.toMatch(/\breceipt sunday\b/i);
  });

  it("rejects adjacent repeated tokens as soup", () => {
    expect(isTokenSoup("receipt sunday pew court date court date brick fatality")).toBe(true);
    expect(isTokenSoup("I told the county witness we carried the fatality")).toBe(false);
  });
});

describe("composed stencils", () => {
  it("writes natural bars and passes the six-point gate for every profile", () => {
    for (const artist of listArtists()) {
      const song = composeSong({ title: artist.name, artistId: artist.id, seed: 7, now });
      expect(song.validation.passed).toBe(6);
      expect(song.lint.filter((issue) => issue.severity === "error")).toEqual([]);
      for (const section of song.sections) {
        for (const line of section.lines) {
          expect(isTokenSoup(line.text), `${artist.id} ${section.id} ${line.bar}: ${line.text}`).toBe(false);
          const last = line.text.toLowerCase().match(/[a-z']+/g)?.at(-1) ?? "";
          if (artist.id === "primo-rice" && section.role === "verse") {
            expect(countSyllables(last)).toBeGreaterThanOrEqual(3);
          }
        }
      }
    }
  });
});
