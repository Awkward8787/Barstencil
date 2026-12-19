import { describe, expect, it } from "vitest";
import { composeSong } from "./compose";
import { toMarkdown, toStudioSheet } from "./exportSong";

const headings = [
  "## Artist style matched",
  "## BPM and key",
  "## Structure map",
  "## Lyrics",
  "## Rhyme scheme",
  "## Hook analysis",
  "## Production notes",
  "## Why this works",
];

describe("exports", () => {
  it("includes the eight required sections and the confidence figure", () => {
    const song = composeSong({
      title: "Parish Ledger",
      artistId: "kendrick-lamar",
      seed: 11,
      now: "2026-01-01T00:00:00.000Z",
    });
    const markdown = toMarkdown(song);
    for (const heading of headings) expect(markdown).toContain(heading);
    expect(markdown).toContain(`${song.confidence}%`);
    expect(markdown).toContain(song.title);
    expect(markdown).toContain("beat 4 ad-lib");
    expect(markdown).not.toContain("apiKey");

    const sheet = toStudioSheet(song);
    expect(sheet).toContain("BARSTENCIL SESSION");
    expect(sheet).toContain(song.title);
    expect(sheet).toContain(`${song.bpm}`);
    expect(sheet).toContain("Gate");
    expect(sheet).toContain(song.key);
  });
});
