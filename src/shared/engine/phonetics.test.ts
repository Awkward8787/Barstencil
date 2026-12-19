import { describe, expect, it } from "vitest";
import { compareRhyme, countPhraseSyllables, countSyllables, findRhymes, syllabify } from "./phonetics";

describe("countSyllables", () => {
  it("counts everyday songwriting words", () => {
    expect(countSyllables("garden")).toBe(2);
    expect(countSyllables("harvest")).toBe(2);
    expect(countSyllables("martian")).toBe(2);
    expect(countSyllables("jordans")).toBe(2);
    expect(countSyllables("fire")).toBe(1);
    expect(countSyllables("desire")).toBe(2);
    expect(countSyllables("honey")).toBe(2);
    expect(countSyllables("money")).toBe(2);
    expect(countSyllables("beautiful")).toBe(3);
    expect(countSyllables("anniversary")).toBe(5);
    expect(countSyllables("imagination")).toBe(5);
    expect(countSyllables("fatality")).toBe(4);
    expect(countSyllables("mentality")).toBe(4);
    expect(countSyllables("create")).toBe(2);
    expect(countSyllables("table")).toBe(2);
  });

  it("treats short tokens and empties as a single syllable or zero", () => {
    expect(countSyllables("a")).toBe(1);
    expect(countSyllables("I")).toBe(1);
    expect(countSyllables("")).toBe(0);
    expect(countSyllables("...")).toBe(0);
  });

  it("sums a phrase and ignores punctuation", () => {
    expect(countPhraseSyllables("porch light stays")).toBe(3);
    expect(countPhraseSyllables("Don't call, when you're lonely.")).toBe(
      countSyllables("Don't") +
        countSyllables("call") +
        countSyllables("when") +
        countSyllables("you're") +
        countSyllables("lonely"),
    );
  });
});

describe("compareRhyme", () => {
  it("hears perfect rhymes on the shared tail", () => {
    const pair = compareRhyme("garden", "harden");
    expect(pair.kind).toBe("perfect");
    expect(pair.score).toBeGreaterThanOrEqual(0.85);

    const money = compareRhyme("money", "honey");
    expect(money.kind).toBe("perfect");
    expect(money.score).toBeGreaterThanOrEqual(0.85);

    const multi = compareRhyme("fatality", "mentality", { minSyllables: 3, maxSyllables: 5 });
    expect(multi.kind).toBe("perfect");
    expect(multi.sharedSyllables).toBeGreaterThanOrEqual(3);
  });

  it("stretches lazy rhymes that start together and then drift", () => {
    const chain = ["martian", "jordans", "garden", "harvest"];
    for (let i = 0; i < chain.length; i += 1) {
      for (let j = i + 1; j < chain.length; j += 1) {
        const left = chain[i];
        const right = chain[j];
        if (!left || !right) throw new Error("chain index");
        const score = compareRhyme(left, right, { lazy: true }).score;
        expect(score).toBeGreaterThanOrEqual(0.45);
      }
    }
    expect(compareRhyme("martian", "computer", { lazy: true }).score).toBeLessThan(0.35);
    expect(compareRhyme("martian", "harvest", { lazy: false }).kind).not.toBe("perfect");
  });

  it("rejects a short word when the window asks for three or more syllables", () => {
    const rejected = compareRhyme("garden", "harden", { minSyllables: 3 });
    expect(rejected.kind).toBe("none");
    expect(rejected.score).toBe(0);
  });

  it("ignores case and trailing punctuation", () => {
    expect(compareRhyme("Garden,", "HARDEN!").kind).toBe("perfect");
  });
});

describe("findRhymes", () => {
  it("returns syllable-bounded rhymes and drops unrelated words", () => {
    const found = findRhymes("mentality", ["fatality", "brutality", "garden", "computer", "vitality"], {
      lazy: false,
      minSyllables: 3,
      maxSyllables: 7,
      limit: 5,
    });
    const words = found.map((item) => item.word);
    expect(words).toContain("fatality");
    expect(words).toContain("brutality");
    expect(words).toContain("vitality");
    expect(words).not.toContain("garden");
    expect(words).not.toContain("computer");
    expect(found[0]?.score).toBeGreaterThanOrEqual(found[1]?.score ?? 0);
  });
});

describe("syllabify", () => {
  it("splits a word into vowel-led parts", () => {
    expect(syllabify("garden")).toHaveLength(2);
    expect(syllabify("fatality").length).toBeGreaterThanOrEqual(3);
    expect(syllabify("")).toEqual([]);
  });
});
