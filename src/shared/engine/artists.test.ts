import { describe, expect, it } from "vitest";
import { artistFromDraft, getArtist, listArtists, validateArtistDraft } from "./artists";

describe("artist DNA", () => {
  it("ships ten structured profiles", () => {
    expect(listArtists().map((artist) => artist.id)).toEqual([
      "kendrick-lamar",
      "future",
      "migos",
      "bryson-tiller",
      "ne-yo",
      "usher",
      "hurricane-wisdom-currensy",
      "larry-june",
      "huncho",
      "primo-rice",
    ]);
    for (const artist of listArtists()) {
      expect(artist.custom).toBe(false);
      expect(artist.epithet.length).toBeGreaterThan(3);
      expect(artist.summary.length).toBeGreaterThan(40);
      expect(artist.vocabulary.length).toBeGreaterThanOrEqual(6);
      expect(artist.whyPatterns.length).toBeGreaterThanOrEqual(3);
      expect(artist.adlib.bank.length).toBeGreaterThanOrEqual(2);
      expect(artist.bpmMin).toBeLessThanOrEqual(artist.bpmMax);
      expect(artist.keys.length).toBeGreaterThan(0);
      expect(artist.progressions[0]?.chords.length).toBeGreaterThan(0);
    }
  });

  it("encodes Kendrick's storyteller constraints", () => {
    const artist = getArtist("kendrick-lamar");
    expect(artist.lazyRhyme).toBe(true);
    expect(artist.minRhymeSyllables).toBe(3);
    expect(artist.maxRhymeSyllables).toBe(5);
    expect(artist.endRhymeBeats).toEqual(expect.arrayContaining([2, 4]));
    expect(artist.tensionArc).toEqual(["slow", "fast", "intermediate"]);
    expect(artist.multiScheme).toBe(true);
    expect(artist.flowSwitchesPerVerse.min).toBeGreaterThanOrEqual(3);
    expect(artist.monologue).toBe(true);
    expect(artist.unreliableNarrator).toBe(true);
    expect(artist.allusions.length).toBeGreaterThanOrEqual(3);
    expect(artist.structureId).toBe("story-rap");
  });

  it("encodes the other nine profiles' signature constraints", () => {
    const future = getArtist("future");
    expect(future.bpmMin).toBe(120);
    expect(future.bpmMax).toBe(140);
    expect(future.delivery).toEqual(expect.arrayContaining(["sung", "rapped"]));
    expect(future.vocal.leadVsAdlib).toMatch(/wider/i);
    expect(future.structureId).toBe("melodic-trap");

    const migos = getArtist("migos");
    expect(migos.defaultFlow).toBe("triplet");
    expect(migos.hookIsFlow).toBe(true);

    const bryson = getArtist("bryson-tiller");
    expect(bryson.structureId).toBe("trapsoul");
    expect(bryson.progressions.some((progression) => progression.chords.some((chord) => /m7b5|aug|7/.test(chord)))).toBe(true);
    expect(bryson.hookPhrase).toMatch(/don't/i);

    expect(getArtist("ne-yo").structureId).toBe("melodic-trap");
    expect(getArtist("usher").albumContinuity).toBe(true);
    expect(getArtist("usher").intent.length).toBeGreaterThan(20);
    expect(getArtist("hurricane-wisdom-currensy").dialect).toBe("gulf");
    expect(getArtist("larry-june").dialect).toBe("bay");
    expect(getArtist("huncho").lazyRhyme).toBe(true);
    expect(getArtist("huncho").dialect).toBe("atlanta");
    expect(getArtist("primo-rice").minRhymeSyllables).toBeGreaterThanOrEqual(3);
  });

  it("validates a custom draft", () => {
    expect(validateArtistDraft({ name: "" }).ok).toBe(false);
    const valid = validateArtistDraft({
      name: "Room Tape",
      epithet: "Night Desk",
      summary: "Short lines, concrete rooms, no slogan rhymes.",
      bpmMin: 120,
      bpmMax: 132,
      minRhymeSyllables: 2,
      maxRhymeSyllables: 4,
      themes: ["regional-authenticity"],
      vocabulary: ["porch", "receipt"],
    });
    expect(valid.ok).toBe(true);
  });

  it("does not copy Huncho's ad-libs, vocal chain, or why text onto custom DNA", () => {
    const huncho = getArtist("huncho");
    const custom = artistFromDraft({ id: "custom-room", name: "Room Tape" });
    expect(custom.adlib).not.toEqual(huncho.adlib);
    expect(custom.vocal).not.toEqual(huncho.vocal);
    expect(custom.whyPatterns).not.toEqual(huncho.whyPatterns);
    expect(custom.custom).toBe(true);
  });
});
